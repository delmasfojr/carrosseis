/* Som limpo para os vídeos gravados com MediaRecorder (✍️ Resolver com a caneta):
   tira o som do vídeo, passa pelo limpador de voz (voz-nucleo.mjs num worker, modo LEVE: só grave/agudo, pausas −6 dB e nível;
   o modo normal, com RNNoise + tira-eco, deixou a voz robótica)
   e regrava só o som, copiando a imagem sem refazer. Mesmo caminho do gravador (gravador.js vozLimpa/trocarSom). */
let operario = null, pedido = 0, actx = null;
const esperando = new Map();

function limparSom(som, modo) {
  if (!operario) {
    operario = new Worker(new URL('./voz-worker.mjs', import.meta.url), {type: 'module'});
    operario.onmessage = e => {
      const p = esperando.get(e.data.id); if (!p) return;
      esperando.delete(e.data.id);
      if (e.data.erro) p.erro(new Error(e.data.erro)); else p.ok(e.data.som);
    };
    operario.onerror = () => {
      for (const p of esperando.values()) p.erro(new Error('o limpador de voz não abriu'));
      esperando.clear(); operario.terminate(); operario = null;
    };
  }
  return new Promise((ok, erro) => {
    const id = ++pedido;
    esperando.set(id, {ok, erro});
    operario.postMessage({id, som, modo}, [som.buffer]);
  });
}

async function mono48(blob) {
  actx ||= new (window.AudioContext || window.webkitAudioContext)();
  const buf = await actx.decodeAudioData(await blob.arrayBuffer());
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 48000)), 48000);
  const f = off.createBufferSource(); f.buffer = buf; f.connect(off.destination); f.start();
  return (await off.startRendering()).getChannelData(0).slice();
}

async function trocarSom(blob, som) {
  const mb = await import(new URL('./vendor/mediabunny.min.mjs', import.meta.url).href);
  const entrada = new mb.Input({source: new mb.BlobSource(blob), formats: mb.ALL_FORMATS});
  const vt = await entrada.getPrimaryVideoTrack(), at = await entrada.getPrimaryAudioTrack();
  if (!vt) throw new Error('vídeo sem imagem');
  const mp4 = vt.codec === 'avc' || vt.codec === 'hevc';
  let codec = null;
  for (const c of (mp4 ? ['aac', 'opus'] : ['opus', 'aac']))
    if (!codec && await mb.canEncodeAudio(c, {numberOfChannels: 1, sampleRate: 48000, bitrate: 160000})) codec = c;
  if (!codec) throw new Error('este aparelho não regrava o som');
  const saida = new mb.Output({format: mp4 ? new mb.Mp4OutputFormat({fastStart: 'in-memory'}) : new mb.WebMOutputFormat(), target: new mb.BufferTarget()});
  const vs = new mb.EncodedVideoPacketSource(vt.codec), as = new mb.AudioBufferSource({codec, bitrate: 160000});
  saida.addVideoTrack(vs, {rotation: vt.rotation || 0}); saida.addAudioTrack(as);
  await saida.start();
  const desloc = Math.max(0, Math.round((at ? await at.getFirstTimestamp() : 0) * 48000));  // o som às vezes começa depois da imagem
  const buf = new AudioBuffer({length: som.length + desloc, numberOfChannels: 1, sampleRate: 48000});
  buf.copyToChannel(som, 0, desloc);
  const imagem = async () => {
    const conf = await vt.getDecoderConfig();
    let primeiro = true;
    for await (const p of new mb.EncodedPacketSink(vt).packets()) { await vs.add(p, primeiro ? {decoderConfig: conf} : undefined); primeiro = false; }
    vs.close();
  };
  const voz = async () => { await as.add(buf); as.close(); };
  await Promise.all([imagem(), voz()]);
  await saida.finalize();
  return new Blob([saida.target.buffer], {type: mp4 ? 'video/mp4' : 'video/webm'});
}

/* devolve uma cópia do vídeo com a voz limpa (o original não muda) */
export async function videoComVozLimpa(blob, modo = 'medio') {
  const som = await limparSom(await mono48(blob), modo);
  return trocarSom(blob, som);
}
