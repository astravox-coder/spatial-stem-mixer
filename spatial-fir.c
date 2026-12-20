// Four independent real FFTs per SIMD vector. Two 128-sample partitions
// cover all nonzero taps of the 48 kHz KEMAR responses. Overlap-add is
// performed after summing the frequency-domain signals for each ear.
// Build with clang --target=wasm32 -O3 -msimd128 -nostdlib -Wl,--no-entry
// -Wl,--export-memory -Wl,--strip-all -o spatial-fir.wasm spatial-fir.c
typedef float vec __attribute__((vector_size(16)));
typedef struct { vec r,i; } bin;
typedef struct { bin h[2][2][128]; } ir;
typedef struct { float r,i; } complex;
#define EX(x) __attribute__((export_name(x)))
#define GROUPS 36
#define DT 128
#define FADE 9
static ir kernel[GROUPS],delta[GROUPS];
static int progress[GROUPS][4],changing[GROUPS];
static float input[GROUPS][4][128],params[4][128],weighted[4][128];
static float output[2][128],tail[2][128];
static complex tw[128],z[256];
static bin acc[2][2][128],f[128];
static int reverse8[256],groups,stage;
EX("input") float *inlet(void){return &input[0][0][0];}
EX("output") float *outlet(void){return &output[0][0];}
EX("taps") float *taps(void){return &params[0][0];}
EX("twiddle") complex *twiddle(void){return tw;}
EX("init") void init(int n){
 groups=(n+3)/4;
 for(int i=0;i<256;i++){
  int r=0;
  for(int j=0;j<8;j++)r=r*2+((i>>j)&1);
  reverse8[i]=r;
 }
}
static inline vec lane(float a[4][128],int i){return (vec){a[0][i],a[1][i],a[2][i],a[3][i]};}
static void fft(float a[4][128]){
 // Pack even and odd samples. The upper half of the input is zero, so
 // the first butterflies simply duplicate a sample at adjacent indices.
 for(int i=0;i<64;i++){
  const int p=reverse8[i]>>1;
  f[p]=f[p+1]=(bin){lane(a,2*i),lane(a,2*i+1)};
 }
 for(int m=2;m<128;m*=2){
  const int step=128/m;
  for(int j=0;j<128;j+=2*m)for(int k=0;k<m;k++){
   const complex w=tw[k*step];
   const bin A=f[j+k],B=f[j+k+m];
   const vec x=B.r*w.r-B.i*w.i,y=B.i*w.r+B.r*w.i;
   f[j+k]=(bin){A.r+x,A.i+y};f[j+k+m]=(bin){A.r-x,A.i-y};
  }
 }
 // Store real DC and Nyquist in the real/imaginary parts of bin zero.
 f[0]=(bin){f[0].r+f[0].i,f[0].r-f[0].i};
 for(int k=1;k<=64;k++){
  const bin A=f[k],B=f[128-k];
  const vec er=(A.r+B.r)*.5f,ei=(A.i-B.i)*.5f;
  const vec or=(A.i+B.i)*.5f,oi=(B.r-A.r)*.5f;
  const complex w=tw[k];
  const vec x=or*w.r-oi*w.i,y=or*w.i+oi*w.r;
  f[k]=(bin){er+x,ei+y};f[128-k]=(bin){er-x,y-ei};
 }
}
EX("set") void set_ir(int channel,int animate){
 int group=channel/4,j=channel&3;
 fft(params);
 float alpha=progress[group][j]?(progress[group][j]-1)/(float)FADE:0;
 for(int e=0;e<2;e++)for(int p=0;p<2;p++)for(int k=0;k<128;k++){
  bin *h=&kernel[group].h[e][p][k],*d=&delta[group].h[e][p][k];
  int i=2*e+p;
  // Dynamic indices are only used when a control changes.
  float *hr=(float *)&h->r,*hi=(float *)&h->i,*dr=(float *)&d->r,*di=(float *)&d->i;
  float re=((float *)&f[k].r)[i],im=((float *)&f[k].i)[i];
  if(animate){
   hr[j]+=dr[j]*alpha;hi[j]+=di[j]*alpha;
   dr[j]=re-hr[j];di[j]=im-hi[j];
  }else{hr[j]=re;hi[j]=im;}
 }
 if(animate){progress[group][j]=1;changing[group]=1;}
}
static inline void accumulate(const ir *h){
 for(int e=0;e<2;e++)for(int p=0;p<2;p++){
  bin *dst=acc[stage^p][e];const bin *coeff=h->h[e][p];
  dst[0].r+=f[0].r*coeff[0].r;dst[0].i+=f[0].i*coeff[0].i;
  for(int k=1;k<128;k++){
   dst[k].r+=f[k].r*coeff[k].r-f[k].i*coeff[k].i;
   dst[k].i+=f[k].r*coeff[k].i+f[k].i*coeff[k].r;
  }
 }
}
static void fade(int g){
 int again=0;
 for(int j=0;j<4;j++){
  const int t=progress[g][j];
  float step=t?1.f/(128*FADE):0;
  for(int i=0;i<128;i++)weighted[j][i]=input[g][j][i]*(((t-1)*128+i)*step);
 }
 fft(weighted);accumulate(&delta[g]);
 for(int j=0;j<4;j++){
  int t=progress[g][j];if(!t)continue;
  if(t<FADE){again=1;progress[g][j]++;continue;}
  progress[g][j]=0;
  for(int e=0;e<2;e++)for(int p=0;p<2;p++)for(int k=0;k<128;k++){
   bin *h=&kernel[g].h[e][p][k],*d=&delta[g].h[e][p][k];
   ((float *)&h->r)[j]+=((float *)&d->r)[j];
   ((float *)&h->i)[j]+=((float *)&d->i)[j];
  }
 }
 changing[g]=again;
}
static inline float total(vec a){return (a[0]+a[1])+(a[2]+a[3]);}
EX("render") void render(void){
 for(int g=0;g<groups;g++){
  fft(input[g]);accumulate(&kernel[g]);
  if(changing[g])fade(g);
 }
 // Reconstruct both ears with a single complex inverse transform.
 bin *L=acc[stage][0],*R=acc[stage][1];
 z[0]=(complex){total(L[0].r),total(R[0].r)};
 z[1]=(complex){total(L[0].i),total(R[0].i)};
 for(int k=1;k<128;k++){
  const float lr=total(L[k].r),li=total(L[k].i),rr=total(R[k].r),ri=total(R[k].i);
  z[reverse8[k]]=(complex){lr-ri,li+rr};z[reverse8[256-k]]=(complex){lr+ri,rr-li};
 }
 for(int k=0;k<128;k++)L[k]=R[k]=(bin){0};
 for(int m=1;m<256;m*=2){
  const int step=128/m;
  for(int j=0;j<256;j+=2*m)for(int k=0;k<m;k++){
   const complex w=tw[k*step],A=z[j+k],B=z[j+k+m];
   const float x=B.r*w.r+B.i*w.i,y=B.i*w.r-B.r*w.i;
   z[j+k]=(complex){A.r+x,A.i+y};z[j+k+m]=(complex){A.r-x,A.i-y};
  }
 }
 for(int i=0;i<128;i++){
  output[0][i]=tail[0][i]+z[i].r/256;output[1][i]=tail[1][i]+z[i].i/256;
  tail[0][i]=z[i+128].r/256;tail[1][i]=z[i+128].i/256;
 }
 stage^=1;
}
