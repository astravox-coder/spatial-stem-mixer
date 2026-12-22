// CPU renderer for the supplied indexed HEAD.glb, sharing depth with the
// room. Build with zig cc -O3 -target wasm32-freestanding -mbulk-memory
// -nostdlib -Wl,--no-entry -Wl,--export-memory visual.c -o visual.wasm
typedef unsigned int U;
typedef struct {float x,y,z;} Vec;
typedef struct {float x,y,z,v;} Projected;
#define EXPORTED(s) __attribute__((export_name(s)))
#define sqrt __builtin_sqrtf
#define floor __builtin_floorf
#define ceil __builtin_ceilf
#define max(a,b) ((a)>(b)?(a):(b))
#define min(a,b) ((a)<(b)?(a):(b))
#define none (-__builtin_inff())
extern unsigned char __heap_base;
EXPORTED("base") U base(void){return (U)&__heap_base;}
 
// Four depth-tested samples per output pixel. Each sample packs 24 bits
// of Z and 8 of intensity. Zero designates the transparent background.
// Depth units are room units and are always within [-2,2] for this mesh.
EXPORTED("render")
void render(const Vec *position,const Vec *normal,const U *indices,
            int count,int size,Projected *coords,U *samples,float *depth,U *rgba,
            const U *palette,int n,float span,float co,float si,float cp,float sp,
            float lightX,float lightY,float lightZ,float diffuse,float mirror){
 const int width=2*n;
 const float half=(float)n-.5f,scale=width/span;
 for(int i=0;i<count;i++){
  Vec a=position[i],b=normal[i];
  float z=si*a.x+co*a.z,d=sp*a.y+cp*z,inv=1.f/(1.f-.025f*d);
  float x=lightX-a.x,y=lightY-a.y,h=lightZ-a.z;
  float cosine=(x*b.x+y*b.y+h*b.z)/sqrt(x*x+y*y+h*h);
  float c=max(0,cosine),root=sqrt(c),p=c*c;p*=p;p*=p;
  float light=32.f+diffuse*root*sqrt(root)+18.f*p*p*p;
  coords[i]=(Projected){half+mirror*(co*a.x-si*a.z)*scale*inv,
    half-(cp*a.y-sp*z)*scale*inv,d*inv,light*inv};
 }
 __builtin_memset(samples,0,width*width*sizeof(U));
 for(int t=0;t<size;t+=3){
  Projected a=coords[indices[t]],b=coords[indices[t+1]],c=coords[indices[t+2]];
  float u=b.y-c.y,v=c.x-b.x,w=c.y-a.y,e=a.x-c.x;
  float det=u*e-v*w;
  if(det*mirror<=1.e-8f)continue;
  int l=(int)ceil(min(a.x,min(b.x,c.x))),r=(int)floor(max(a.x,max(b.x,c.x)));
  int top=(int)ceil(min(a.y,min(b.y,c.y))),bottom=(int)floor(max(a.y,max(b.y,c.y)));
  l=max(0,l);r=min(width-1,r);top=max(0,top);bottom=min(width-1,bottom);
  if(l>r||top>bottom)continue;
  float f=1.f/det;
  u*=f;v*=f;w*=f;e*=f;
  for(int j=top;j<=bottom;j++){
   float y=j-c.y,du=v*y,dv=e*y;
   U *line=samples+j*width;
   for(int i=l;i<=r;i++){
    float x=i-c.x,sa=u*x+du,sb=w*x+dv,sc=1.f-sa-sb;
    if(sa<-.000003f||sb<-.000003f||sc<-.000003f)continue;
    float p=sa*a.z+sb*b.z+sc*c.z,s=1.f/(1.f+p*.025f);
    U z=(U)((p*s+3.f)*2097152.f);
    float tone=(sa*a.v+sb*b.v+sc*c.v)*s+.5f;
    U value=(z<<8)|(U)min(255.f,tone);
    if(value>line[i])line[i]=value;
   }
  }
 }
 for(int y=0;y<n;y++){
  const U *row=samples+2*width*y;
  for(int x=0;x<n;x++){
   int i=y*n+x;
   U a=row[2*x],b=row[2*x+1],c=row[2*x+width],d=row[2*x+width+1];
   U closest=max(max(a,b),max(c,d));
   if(!closest){depth[i]=none;rgba[i]=0;continue;}
   int hits=(a!=0)+(b!=0)+(c!=0)+(d!=0);
   U lum=((a&255)+(b&255)+(c&255)+(d&255)+hits/2)/hits;
   depth[i]=(float)(closest>>8)*(1.f/2097152.f)-3.f;
   rgba[i]=(((hits*255+2)/4)<<24)|lum;
  }
 }
 // Opposed samples cancel planar slopes. Three radii shade the folds of
 // the ear, lips and orbits, always with respect to the active camera.
 int offsets[12],j=0;float factors[12],pixel=n/span;
 for(int k=0;k<3;k++){
  int r=(int)(pixel*(k==0?.034f:k==1?.09f:.18f)+.5f);
  r=max(r,1);
  int diag=(int)(r*.70710678f+.5f);
  offsets[j]=r;offsets[j+1]=r*n;offsets[j+2]=diag*(n+1);offsets[j+3]=diag*(n-1);
  for(int m=0;m<4;m++)factors[j++]=pixel/r;
 }
 for(int i=0;i<n*n;i++){
  float z=depth[i];if(z==none)continue;
  float occ=0;
  for(int k=0;k<12;k++){
   int delta=offsets[k];if(i<delta||i+delta>=n*n)continue;
   float a=depth[i-delta],b=depth[i+delta];
   if(a==none||b==none)continue;
   float p=(a-z)*factors[k],q=(b-z)*factors[k];
   if(p+q<=0.f)continue;
   float shade=p/sqrt(1.f+p*p)+q/sqrt(1.f+q*q)-.035f;
   occ+=max(0.f,shade);
  }
  U tone=(U)((rgba[i]&255)*(1.f-min(.48f,occ*.054f))+.5f);
  rgba[i]=(rgba[i]&0xff000000U)|palette[tone];
 }
}
