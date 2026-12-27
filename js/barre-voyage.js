// La barre des voyages et des balades : la vitesse et la caméra se règlent d'un geste, et le choix
// du parcours a son propre écran. Rien ne change de parcours par mégarde.
const $ = (id) => document.getElementById(id);

const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};
const key = (name) => `<b class="key" data-key="${name}"></b>`;
const stepper = (id, label, prev, next) => `<div class="stepper" data-id="${id}">
  <button type="button" data-step="-1" aria-label="${label} : précédent">${key(prev)}<i>‹</i></button>
  <span><small>${label}</small><strong></strong></span>
  <button type="button" data-step="1" aria-label="${label} : suivant"><i>›</i>${key(next)}</button>
</div>`;

const KINDS = {
  coaster: { speed: 'ride-speed', view: 'view-pick', pick: 'ride-pick', chooser: 'Choisir un voyage', trip: 'voyage' },
  balade: { speed: 'boat-speed', view: 'boat-pick', pick: 'river-pick', chooser: 'Choisir une balade', trip: 'balade' },
};

export class TravelBars {
  // « api » : step(groupe, sens), view(sens), pick(mode, index), options(mode), open(écran), current(mode).
  constructor(api) {
    this.api = api;
    this.bars = {};
    for (const [mode, kind] of Object.entries(KINDS)) {
      const bar = el(`<div class="row travel-bar" role="group" aria-label="Commandes du trajet">
        ${stepper('speed', mode === 'coaster' ? 'Vitesse · maintenir : turbo' : 'Vitesse', 'slower', 'faster')}
        ${stepper('view', 'Caméra', 'camprev', 'camnext')}
        <button type="button" class="chip" data-act="choose">${key('choose')} <span>${kind.chooser}</span></button>
        <button type="button" class="chip" data-act="options">${key('options')} <span>Options</span></button>
      </div>`);
      bar.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;
        button.blur();
        const id = button.closest('.stepper')?.dataset.id;
        if (id === 'speed') api.step(kind.speed, Number(button.dataset.step));
        else if (id === 'view') api.view(Number(button.dataset.step));
        else if (button.dataset.act === 'choose') this.choose(mode);
        else if (button.dataset.act === 'options') this.options(mode);
      });
      const block = document.querySelector(`.mode.${mode}`);
      block.insertBefore(bar, block.querySelector('.tips'));
      this.bars[mode] = bar;
    }
    this.refresh();
  }

  // Recopie dans la barre ce qui est réellement réglé.
  refresh() {
    for (const [mode, kind] of Object.entries(KINDS)) {
      for (const [id, group] of [['speed', kind.speed], ['view', kind.view]]) {
        const on = document.querySelector(`#${group} button[aria-pressed="true"]`);
        const out = this.bars[mode]?.querySelector(`[data-id="${id}"] strong`);
        if (out && on && out.dataset.value !== on.dataset.value) {
          out.dataset.value = on.dataset.value;
          out.textContent = on.textContent;
        }
      }
    }
  }

  // L'écran du choix : une carte par parcours, celui en cours est marqué.
  choose(mode) {
    const kind = KINDS[mode], current = this.api.current(mode);
    const items = [...document.querySelectorAll(`#${kind.pick} button`)].map((b, i) => ({
      label: b.querySelector('strong').textContent,
      sub: b.querySelector('small')?.textContent ?? '',
      art: b.querySelector('canvas'),
      pressed: i === current,
      run: () => this.api.pick(mode, i),
    }));
    this.api.open({ title: kind.chooser, text: `Le trajet continue tant que vous n’avez pas choisi votre prochain ${kind.trip === 'balade' ? 'parcours' : 'voyage'}.`, items, kind: 'parcours' }, current);
  }

  options(mode, at = 0) {
    this.api.open({ title: 'Options du trajet', items: this.api.options(mode), kind: 'options' }, at);
  }
}
