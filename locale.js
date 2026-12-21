'use strict';
let lang='es';
const words=new Map();
for(const row of `Modo oscuro|Dark mode|Modo escuro
Compuerta por nivel|Level gated|Gate por nível
VAD de WebRTC. Puede confundir música con voz.|WebRTC VAD can mistake music for speech.|O VAD WebRTC pode confundir música com voz.
No se pudo exportar.|Export failed.|Falha ao exportar.
No se pudo cargar HEAD.glb. Abre la página desde un servidor web.|Could not load HEAD.glb. Open the page from a web server.|Não foi possível carregar HEAD.glb. Abra a página em um servidor web.
No se pudo cargar KEMAR.|Could not load KEMAR.|Não foi possível carregar KEMAR.
No se pudo abrir el banco KEMAR. Recarga con conexión.|Could not load the KEMAR bank. Reload while online.|Não foi possível abrir o banco KEMAR. Recarregue com conexão.
Carga primero la referencia.|Load a reference first.|Carregue a referência primeiro.
Máximo de 118 objetos. Asigna pistas a la cama 7.1.2.|Up to 118 objects. Route tracks to the 7.1.2 bed.|Até 118 objetos. Envie faixas para o bed 7.1.2.
Las fuentes de la sesión tienen frecuencias distintas.|Source sample rates differ.|As taxas de amostragem são diferentes.
Este navegador no permitió iniciar la sesión ADM a 48 kHz.|This browser could not start a 48 kHz ADM session.|O navegador não iniciou a sessão ADM a 48 kHz.
Vuelve a pulsar reproducir para activar el audio.|Press Play again to enable audio.|Pressione Reproduzir de novo para ativar o áudio.
El navegador no habilitó las salidas discretas.|The browser did not enable discrete outputs.|O navegador não habilitou as saídas discretas.
El dispositivo no ofrece|Device does not provide|O dispositivo não oferece
salidas. Usa la sala virtual.|outputs. Use virtual monitoring.|saídas. Use a sala virtual.
Medición de sonoridad no disponible.|Loudness metering unavailable.|Medição de sonoridade indisponível.
respuesta estimada|estimated response|resposta estimada
Pulso · mono|Pulse · mono|Pulso · mono
Pulso · paneado|Pulse · panned|Pulso · panorâmica
WAV incompleto|Truncated WAV|WAV incompleto
Error de lectura WAV|WAV read error|Erro de leitura WAV
discreto|discrete|discreto
Se quitarán|Removing|Serão removidas
pistas de esta sesión. Los archivos originales se conservan.|tracks from the session. Original files are preserved.|faixas da sessão. Os arquivos originais serão mantidos.
Idioma|Language|Idioma
Mostrar u ocultar pistas|Show or hide tracks|Mostrar ou ocultar faixas
Sala 3D|3D Room|Sala 3D
Análisis|Analysis|Análise
Guía del mezclador|Mixer guide|Guia do mixer
Importar|Import|Importar
Exportar|Export|Exportar
Pistas|Tracks|Faixas
pistas|tracks|faixas
Sesión|Session|Sessão
Deshacer edición|Undo edit|Desfazer edição
Rehacer edición|Redo edit|Refazer edição
Expandir inspector|Expand inspector|Expandir inspetor
Restablecer transparencia|Reset transparency|Redefinir transparência
Tinte del vidrio|Glass tint|Tonalidade do vidro
Transparente|Clear|Transparente
Tintado|Tinted|Tonalizado
Modo claro|Light mode|Modo claro
Zoom|Zoom|Zoom
Tiempo restante|Time remaining|Tempo restante
Mostrar forma de onda|Show waveform|Mostrar forma de onda
Vista cenital|Top view|Vista superior
Añadir pistas|Add tracks|Adicionar faixas
Silenciar|Mute|Silenciar
Solo|Solo|Solo
Controles de pista|Track controls|Controles da faixa
Selección múltiple|Multi-select|Seleção múltipla
Perspectiva 3D|3D perspective|Perspectiva 3D
Vista superior|Top view|Vista superior
Vista frontal|Front view|Vista frontal
Mostrar altavoces|Show speakers|Mostrar alto-falantes
Restablecer cámara|Reset camera|Redefinir câmera
Altavoces|Speakers|Alto-falantes
Perspectiva|Perspective|Perspectiva
Superior|Top|Superior
Frontal|Front|Frontal
Órbita|Orbit|Órbita
Objetos|Objects|Objetos
objetos|objects|objetos
Acercar|Zoom in|Ampliar
Alejar|Zoom out|Reduzir
Frente|Front|Frente
Atrás|Rear|Trás
Plegar inspector|Collapse inspector|Recolher inspetor
Ocultar inspector|Hide inspector|Ocultar inspetor
Inspector|Inspector|Inspetor
Posición horizontal|Horizontal position|Posição horizontal
Restablecer posición y nivel|Reset position and level|Redefinir posição e nível
Azimut|Azimuth|Azimute
Elevación|Elevation|Elevação
Distancia|Distance|Distância
Anchura estéreo|Stereo width|Abertura estéreo
Ganancia|Gain|Ganho
Envío LFE a −10 dB para formatos multicanal|LFE send at −10 dB for multichannel formats|Envio LFE a −10 dB para formatos multicanal
Eliminar selección|Remove selection|Remover seleção
Edición conjunta · valores absolutos|Group edit · absolute values|Edição em grupo · valores absolutos
Estéreo|Stereo|Estéreo
Piano eléctrico|Electric piano|Piano elétrico
Bajo|Bass|Baixo
Batería|Drums|Bateria
Sintetizador|Synthesizer|Sintetizador
Percusión|Percussion|Percussão
Detener|Stop|Parar
Reproducir|Play|Reproduzir
Pausar|Pause|Pausar
Repetir|Loop|Repetir
Posición de reproducción|Playback position|Posição de reprodução
Monitoreo|Monitoring|Monitoração
MONITOREO|MONITORING|MONITORAÇÃO
Cargar referencias Dolby y Apple|Load Dolby and Apple references|Carregar referências Dolby e Apple
Medidores y nivel de salida|Meters and output level|Medidores e nível de saída
Audífonos|Headphones|Fones de ouvido
Salidas físicas|Hardware outputs|Saídas físicas
Referencias externas|External references|Referências externas
Sin archivo|No file|Sem arquivo
Cerrar|Close|Fechar
Sonoridad|Loudness|Sonoridade
Corto plazo|Short-term|Curto prazo
Momentánea|Momentary|Momentânea
Integrada|Integrated|Integrada
Pico real|True peak|Pico verdadeiro
Voz estimada|Speech estimate|Voz estimada
Máster|Master|Master
Reiniciar medición|Reset meters|Reiniciar medição
Pausar medición|Pause meters|Pausar medição
Metadatos ADM|ADM metadata|Metadados ADM
Asignación|Routing|Roteamento
Objeto|Object|Objeto
Cama 7.1.2|7.1.2 bed|Bed 7.1.2
Modo binaural|Binaural render mode|Modo binaural
Tamaño del objeto|Object size|Tamanho do objeto
Ignorar ajustes de nivel de reducción|Bypass downmix trims|Ignorar ajustes de downmix
Al asignar a la cama se suman las señales y dejan de ser objetos independientes.|Routing to the bed sums signals and removes individual object control.|O envio ao bed soma os sinais e elimina o controle individual dos objetos.
Solo para ADM BWF con cama. El monitoreo KEMAR no simula los modos binaurales Dolby.|Only for ADM BWF with a bed. KEMAR monitoring does not emulate Dolby binaural modes.|Somente para ADM BWF com bed. O monitoramento KEMAR não simula os modos binaurais Dolby.
Aplicar a la selección|Apply to selection|Aplicar à seleção
Exportar sesión|Export session|Exportar sessão
Formato de salida|Output format|Formato de saída
Frecuencia de fotogramas|Frame rate|Taxa de quadros
Modo binaural de la cama|Bed binaural render mode|Modo binaural do bed
pistas en la cama|tracks in bed|faixas no bed
Exceso de objetos|Too many objects|Excesso de objetos
Asignar las últimas pistas a la cama|Route last tracks to the bed|Enviar as últimas faixas ao bed
Cama 7.1.2 y objetos estáticos. Incluye axml, chna y dbmd. Las elevaciones negativas se ajustan a 0°. Sin validación oficial Dolby.|7.1.2 bed and static objects with axml, chna and dbmd. Elevations below 0° are clamped to 0°. No official Dolby validation.|Bed 7.1.2 e objetos estáticos com axml, chna e dbmd. Elevações negativas são ajustadas a 0°. Sem validação oficial da Dolby.
ADM polar para EBU. Un objeto por emisor, sin cama ni LFE.|Polar ADM for EBU. One object per emitter, without bed or LFE.|ADM polar para EBU. Um objeto por emissor, sem bed ou LFE.
Orden WAV|WAV channel order|Ordem WAV
Render binaural con filtros KEMAR.|Binaural render using KEMAR filters.|Renderização binaural com filtros KEMAR.
Paneo de potencia constante sin HRTF.|Constant-power panning without HRTF.|Panorâmica de potência constante sem HRTF.
canales|channels|canais
Se aplican máster, distancia, silencios y solos. Sin referencias externas.|Master gain, distance, mute and solo are applied. External references are excluded.|Inclui ganho master, distância, mudo e solo. Referências externas são excluídas.
Escribir directamente en disco|Write directly to disk|Gravar diretamente no disco
Renderizar WAV|Render WAV|Renderizar WAV
Guardar ajustes JSON|Save settings as JSON|Salvar ajustes JSON
Abrir ajustes JSON|Load JSON settings|Abrir ajustes JSON
El JSON guarda posiciones y niveles. Para restaurarlo, importa primero los mismos archivos de audio.|JSON stores positions and levels. Import the same audio files before restoring it.|O JSON armazena posições e níveis. Importe os mesmos arquivos de áudio antes de restaurá-lo.
Renderizando en este dispositivo…|Rendering locally…|Renderizando neste dispositivo…
Cancelar|Cancel|Cancelar
Render terminado|Render complete|Renderização concluída
Pico de muestra|Sample peak|Pico de amostra
Hay recorte. Reduce el máster antes de volver a exportar.|Clipping detected. Lower the master gain before exporting again.|Há saturação. Reduza o ganho master antes de exportar novamente.
Descargar WAV|Download WAV|Baixar WAV
Volver a formatos|Back to formats|Voltar aos formatos
Análisis de pares|Pair analysis|Análise de pares
Compara un stem sin paneo con su mezcla estéreo. Usa el mismo fragmento, con el mismo inicio y la misma reverb.|Compare an unpanned stem with its stereo mix. Use the same excerpt, start time and reverb.|Compare uma faixa sem panorâmica com a mixagem estéreo. Use o mesmo trecho, início e reverberação.
Fuente sin paneo|Unpanned source|Fonte sem panorâmica
Mono o estéreo|Mono or stereo|Mono ou estéreo
Elegir WAV|Choose WAV|Escolher WAV
Referencia paneada|Panned reference|Referência com panorâmica
Estimar paneo|Estimate panning|Estimar panorâmica
Probar con ejemplo|Try example|Usar exemplo
Estimación estéreo|Stereo estimate|Estimativa estéreo
Fuente|Source|Fonte
Referencia|Reference|Referência
Ajuste|Fit|Ajuste
Anchura|Width|Abertura
Error relativo|Relative error|Erro relativo
Detener comparación|Stop comparison|Parar comparação
Añadir a la sala|Add to room|Adicionar à sala
El ajuste busca el azimut, la anchura y la ganancia que producen el menor error de señal en el modo Estéreo. Usa una posición frontal estática a 0° de elevación. Dos canales por sí solos no determinan la altura, la distancia ni la posición frontal o posterior.|The fit minimizes stereo signal error over azimuth, width and gain at a fixed frontal position and 0° elevation. Two channels alone cannot determine height, distance or front versus rear.|O ajuste minimiza o erro estéreo para azimute, abertura e ganho em posição frontal fixa a 0° de elevação. Dois canais não determinam altura, distância ou posição frontal ou traseira.
La primera importación sustituye las pistas de demostración.|The first import replaces the demo tracks.|A primeira importação substitui as faixas de demonstração.
Las pistas se conservan mientras la página siga abierta.|Tracks remain available while the page is open.|As faixas são mantidas enquanto a página estiver aberta.
Seleccionar todas|Select all|Selecionar todas
Restablecer ajustes|Reset settings|Redefinir ajustes
Vaciar sesión|Clear session|Limpar sessão
Cargar demo|Load demo|Carregar demonstração
Prueba de elevación|Elevation test|Teste de elevação
Nivel máster y medidores|Master level and meters|Nível master e medidores
Sesión local|Local session|Sessão local
Posición y selección|Position and selection|Posição e seleção
Eliminar pistas|Remove tracks|Remover faixas
Eliminar|Remove|Remover
¿Sustituir la sesión actual por la demo?|Replace this session with the demo?|Substituir a sessão atual pela demonstração?
Azimut de prueba|Test azimuth|Azimute de teste
Los cambios de esta prueba no modifican la mezcla.|This test does not change the mix.|O teste não modifica a mixagem.
Usa audífonos y empieza a bajo volumen. Cada botón reproduce el mismo pulso de ruido filtrado con KEMAR. Compara −29°, −30° y −31° y luego los dos extremos.|Wear headphones and start at low volume. Each button plays the same KEMAR-filtered noise pulse. Compare −29°, −30° and −31°, then both extremes.|Use fones e comece com volume baixo. Cada botão toca o mesmo pulso de ruído filtrado com KEMAR. Compare −29°, −30° e −31°, depois os extremos.
Importa renders estéreo del mismo proyecto, con el mismo inicio. Al cambiar de monitor se conserva el tiempo. Estos archivos se reproducen tal cual con el nivel máster, sin volver a espacializarlos.|Import aligned stereo renders of this project. Switching preserves the playhead. References play at master level without further spatial processing.|Importe renderizações estéreo alinhadas do projeto. A troca preserva a posição. As referências usam o ganho master sem nova espacialização.
La primera importación sustituye la demo. Guarda tus ajustes antes de recargar. El audio se procesa en este dispositivo.|Importing replaces the demo. Save settings before reloading. Audio stays on this device.|A importação substitui a demonstração. Salve os ajustes antes de recarregar. O áudio fica neste dispositivo.
Arrastra una esfera sobre el plano horizontal. Usa la vista frontal para moverla verticalmente o pulsa Mayús al arrastrar. Pellizca para acercar. Toca el fondo para deseleccionar. El cuadrado punteado activa la selección múltiple. Puedes escribir valores exactos.|Drag a sphere horizontally. Use front view or Shift-drag for height. Pinch to zoom. Tap the background to deselect. The dotted square enables multi-select. Enter exact values in the inspector.|Arraste uma esfera na horizontal. Use a vista frontal ou Shift para altura. Aproxime com os dedos. Toque no fundo para desmarcar. O quadrado pontilhado ativa a seleção múltipla. Digite valores no inspetor.
La elevación gráfica es lineal e independiente de la distancia horizontal. A ±90° la dirección sonora se centra. Por debajo de −40° las respuestas son estimadas. Usa Estéreo para comparar sin HRTF. El icono de audífonos abre los renders externos.|Elevation is linear and independent of horizontal distance. At ±90° the response is centered. Below −40° responses are estimated. Use Stereo to bypass HRTF. The headphones icon opens external renders.|A elevação é linear e independente da distância horizontal. A ±90° a resposta é centralizada. Abaixo de −40° as respostas são estimadas. Use Estéreo para comparar sem HRTF. O ícone dos fones abre renderizações externas.
HRTF © 1994 MIT Media Laboratory, Bill Gardner y Keith Martin. Filtros derivados de KEMAR. La escucha en segundo plano depende de iPadOS.|HRTF © 1994 MIT Media Laboratory, Bill Gardner and Keith Martin. Filters derived from KEMAR. Background playback depends on iPadOS.|HRTF © 1994 MIT Media Laboratory, Bill Gardner e Keith Martin. Filtros derivados de KEMAR. A reprodução em segundo plano depende do iPadOS.
Selección múltiple activa · toca para añadir o quitar|Multi-select enabled · tap to add or remove|Seleção múltipla ativa · toque para adicionar ou remover
Selección individual|Single selection|Seleção individual
Envío LFE activo · solo multicanal · −10 dB / 120 Hz|LFE send on · multichannel only · −10 dB / 120 Hz|Envio LFE ativo · apenas multicanal · −10 dB / 120 Hz
Envío LFE desactivado|LFE send off|Envio LFE desativado
Máximo de 72 pistas por sesión.|Up to 72 tracks per session.|Máximo de 72 faixas por sessão.
pistas importadas|tracks imported|faixas importadas
Ajustes restaurados|Settings restored|Ajustes restaurados
Importa primero los mismos WAV de la sesión guardada.|First import the WAV files from the saved session.|Importe primeiro os mesmos arquivos WAV da sessão salva.
Importa stems WAV o abre la demo desde el menú de sesión.|Import WAV stems or open the demo in the session menu.|Importe faixas WAV ou abra a demonstração no menu da sessão.
Se necesita un WAV estéreo.|A stereo WAV file is required.|É necessário um WAV estéreo.
Se admiten stems mono y estéreo.|Mono and stereo stems are supported.|São aceitas faixas mono e estéreo.
Elige un archivo WAV válido.|Choose a valid WAV file.|Escolha um arquivo WAV válido.
WAV inválido|Invalid WAV|WAV inválido
Usa WAV PCM de 16, 24 o 32 bits.|Use 16-, 24- or 32-bit PCM WAV.|Use WAV PCM de 16, 24 ou 32 bits.
Lectura demasiado lenta. Reanuda la reproducción.|File reading fell behind. Resume playback.|Leitura lenta. Retome a reprodução.
Ajuste añadido · escucha estéreo|Fit added · stereo monitoring|Ajuste adicionado · monitoração estéreo
Duraciones distintas. Solo se analizó la parte común.|Different durations. Only the shared interval was analyzed.|Durações diferentes. Apenas o trecho comum foi analisado.
Coincidencia baja. Comprueba alineación, efectos y automatización.|Low match. Check alignment, effects and automation.|Baixa correspondência. Verifique alinhamento, efeitos e automação.
El porcentaje indica energía explicada por el modelo. La comparación usa el mismo nivel de escucha en las tres versiones.|The percentage is the energy explained by the model. All three versions use the same listening level.|A porcentagem indica a energia explicada pelo modelo. As três versões usam o mesmo nível de escuta.
Se detectó silencio en uno de los archivos.|Silence detected in one file.|Silêncio detectado em um arquivo.
No se pudo calcular el ajuste.|Could not calculate the fit.|Não foi possível calcular o ajuste.
Sala tridimensional. Arrastra para girar, pellizca para acercar.|3D room. Drag to rotate, pinch to zoom.|Sala 3D. Arraste para girar, aproxime com os dedos.`.split('\n')){
 const tuple=row.split('|');words.set(tuple[0],tuple)
}
function tr(key){return words.get(key)?.[lang==='en'?1:lang==='pt'?2:0]??key}
const sources=new WeakMap();
function localize(root){
 if(!root||root.nodeType!==1||root.closest('svg,script,#language,style'))return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 for(let n=root;n;n=walk.nextNode()){
  if(n.nodeType===1){
   if(n.matches('script,svg,style,.pick'))continue;
   for(let attr of ['title','aria-label','label']){
    if(!n.hasAttribute(attr))continue;
    const key=attr==='title'?'tip':attr==='aria-label'?'aria':'opt';
    const raw=n.getAttribute(attr);
    if(words.has(raw))n.dataset[key]=raw;
    if(n.dataset[key]&&raw!==tr(n.dataset[key]))n.setAttribute(attr,tr(n.dataset[key]))
   }
  }else{
   const parent=n.parentElement;
   if(!parent||parent.closest('script,style,svg,#language,#namedolby,#nameapple')||(!isDemo&&parent.closest('.pick,#obj')))continue;
   const raw=n.data.trim();if(!raw)continue;
   const key=sources.get(n)??raw;
   if(!words.has(key))continue;
   sources.set(n,key);const value=tr(key);
   if(value!==raw)n.data=n.data.replace(raw,value)
  }
 }
}
function setLanguage(value){
 lang=['es','pt','en'].includes(value)?value:'es';$('language').value=lang;
 document.documentElement.lang=lang;
 try{localStorage.spatialLanguage=lang}catch{}
 populateModes();refresh();localize(document.body);draw()
}
new MutationObserver(records=>{
 const roots=new Set();
 for(const rec of records){
  if(['clock','duration','peak','layout','cam','meterTime','gainVal'].includes(rec.target.id)||rec.target.id?.startsWith('lu-'))continue;
  for(const n of rec.addedNodes)if(n.nodeType===1||n.nodeType===3)roots.add(n.nodeType===3?n.parentElement:n)
 }
 for(const el of roots)if(el?.isConnected)localize(el)
}).observe(document.body,{childList:true,subtree:true});
$('language').onchange=e=>setLanguage(e.target.value);
let saved='es';try{saved=localStorage.spatialLanguage||saved}catch{}
setLanguage(saved);
