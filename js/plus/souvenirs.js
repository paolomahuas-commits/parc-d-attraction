// Ce qu'on rapporte du parc : la photo prise pendant le manège (90), le film du tour (98), l'album
// (116) et l'enregistrement sur l'appareil.
import { sharingAllowed } from '../compte.js';
import { THREE } from '../core.js';
import { sound } from '../audio.js';

const WIDTH = 640, HEIGHT = 360, KEEP = 12;
const look = new THREE.Vector3();

// Une image « data: » redevient un fichier, sans passer par le réseau.
function toBlob(url) {
  const [head, body] = url.split(',');
  const text = atob(body), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return new Blob([bytes], { type: head.slice(5, head.indexOf(';')) });
}

const slug = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'parc';

export class Souvenirs {
  constructor({ store, recall }) {
    this.store = store;
    this.queue = [];
    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.15, 1500);
    this.canvas = document.createElement('canvas');
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    let kept = [];
    try { kept = JSON.parse(recall('album') ?? '[]'); } catch { kept = []; }
    this.album = Array.isArray(kept) ? kept.filter((k) => typeof k?.url === 'string' && k.url.startsWith('data:image/')) : [];
    this.recorder = null;
    this.clip = null;
    this.save = null; // connu un peu après le démarrage
    this.ready = this.findSaver().then((save) => (this.save = save));
  }

  // ---------- Enregistrer sur l'appareil ----------
  async findSaver() {
    if (window.claude?.use) {
      const downloads = await window.claude.use('downloads').catch(() => null);
      return downloads ? (filename, data) => downloads.save({ filename, data }) : null;
    }
    // Hors de Claude (GitHub Pages) : le navigateur s'en charge.
    return (filename, data) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      return Promise.resolve({ status: 'saved' });
    };
  }

  // Renvoie une phrase à afficher.
  async download(name, ext, data) {
    // 290. Le contrôle parental ferme aussi la sortie des images et des fichiers.
    if (!sharingAllowed()) return 'Le contrôle parental a désactivé le partage.';
    if (!this.save) return 'L’enregistrement n’est pas possible sur cet écran.';
    try {
      await this.save(`${slug(name)}.${ext}`, typeof data === 'string' ? toBlob(data) : data);
      return 'C’est enregistré !';
    } catch (error) {
      return error?.code === 'declined' ? 'Enregistrement annulé.' : 'L’enregistrement n’a pas marché.';
    }
  }

  // ---------- La photo ----------
  // On note la demande ; l'image est tirée juste avant le prochain dessin.
  shoot(guest, view = null) {
    const shot = { url: null };
    this.queue.push({ guest, shot, view });
    return shot;
  }

  // Un appareil posé devant le siège, comme au bout des vraies montagnes russes.
  develop(renderer, scene, prepare) {
    if (!this.queue.length) return;
    for (const { guest, shot, view } of this.queue.splice(0)) {
      const seat = guest.riding?.seat;
      if (!seat?.parent) continue;
      seat.updateWorldMatrix(true, false);
      this.camera.position.fromArray(guest.base.photoFrom ?? [0.35, 1.7, 2.9]).applyMatrix4(seat.matrixWorld);
      this.camera.lookAt(look.set(0, 0.92, 0).applyMatrix4(seat.matrixWorld));
      if (view) this.camera.position.copy(view.pos), this.camera.lookAt(look.copy(view.target));
      // Ce qui passe juste devant l'objectif (mât, voiture de devant) n'est pas dessiné.
      this.camera.near = Math.max(0.15, this.camera.position.distanceTo(look) - 1.4);
      const source = renderer.domElement;
      this.camera.aspect = source.width / source.height;
      // On cadre le centre : un peu plus large sur un écran en hauteur.
      this.camera.fov = this.camera.aspect < 1 ? 62 : 46;
      this.camera.updateProjectionMatrix();
      prepare();
      renderer.setRenderTarget(null);
      renderer.render(scene, this.camera);
      const k = Math.min(source.width / WIDTH, source.height / HEIGHT);
      const w = WIDTH * k, h = HEIGHT * k;
      this.canvas.getContext('2d').drawImage(source, (source.width - w) / 2, (source.height - h) / 2, w, h, 0, 0, WIDTH, HEIGHT);
      shot.url = this.canvas.toDataURL('image/jpeg', 0.82);
    }
  }

  // ---------- L'album ----------
  keep(data) {
    if (!data.photo?.url) return;
    this.album.unshift({ url: data.photo.url, name: data.name, stars: data.stars ?? 0, score: data.score ?? 0, date: new Date().toLocaleDateString('fr-FR') });
    this.album.length = Math.min(this.album.length, KEEP);
    this.store('album', JSON.stringify(this.album));
  }

  // ---------- Le film ----------
  get canFilm() { return Boolean(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream); }
  get filming() { return Boolean(this.recorder); }

  startFilm(canvas, name, done) {
    if (!this.canFilm || this.recorder) return false;
    const type = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return false;
    const stream = canvas.captureStream(30);
    // Le son du parc accompagne l'image.
    let tap = null;
    if (sound.ctx?.createMediaStreamDestination) {
      tap = sound.ctx.createMediaStreamDestination();
      sound.master.connect(tap);
      for (const track of tap.stream.getAudioTracks()) stream.addTrack(track);
    }
    const chunks = [];
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4_000_000 });
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      if (tap) sound.master.disconnect(tap);
      stream.getTracks().forEach((t) => t.stop());
      clearTimeout(this.limit);
      this.recorder = null;
      this.onFoot = false;
      this.clip = chunks.length ? { blob: new Blob(chunks, { type }), name, ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' } : null;
      done?.(this.clip);
    };
    recorder.start(500);
    this.recorder = recorder;
    // Une minute au plus : le fichier reste léger à partager.
    this.limit = setTimeout(() => this.stopFilm(), 60_000);
    return true;
  }

  stopFilm() {
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
  }

  async saveFilm() {
    if (!this.clip) return 'Aucun film à enregistrer.';
    return this.download(`film-${this.clip.name}`, this.clip.ext, this.clip.blob);
  }
}
