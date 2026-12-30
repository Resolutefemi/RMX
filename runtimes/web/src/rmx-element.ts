import { loadRmxb, type RmxScene } from './rmx-player';

function toCss(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length === 8) {
    const a = parseInt(h.slice(0, 2), 16) / 255;
    const r = parseInt(h.slice(2, 4), 16);
    const g = parseInt(h.slice(4, 6), 16);
    const b = parseInt(h.slice(6, 8), 16);
    return `rgba(${r},${g},${b},${a.toFixed(3)})`;
  }
  return `#${h}`;
}

/**
 * Framework-agnostic Custom Element: `<rmx-player src="scene.rmx.json" width="240" height="240"></rmx-player>`
 * Works in plain HTML, Vue, Svelte, Astro, Webflow, and React.
 */
export function registerRmxElement(tagName = 'rmx-player'): void {
  if (typeof window === 'undefined' || !('customElements' in window)) return;
  if (customElements.get(tagName)) return;

  class RmxPlayerElement extends HTMLElement {
    private canvas: HTMLCanvasElement;
    private raf = 0;
    private scene: RmxScene | null = null;
    private frame = 0;

    static get observedAttributes(): string[] {
      return ['src', 'width', 'height'];
    }

    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.canvas = document.createElement('canvas');
      this.canvas.style.display = 'block';
      this.canvas.style.maxWidth = '100%';
      this.shadowRoot?.appendChild(this.canvas);
    }

    connectedCallback(): void {
      void this.loadSource();
    }

    disconnectedCallback(): void {
      cancelAnimationFrame(this.raf);
    }

    attributeChangedCallback(): void {
      if (this.isConnected) void this.loadSource();
    }

    private async loadSource(): Promise<void> {
      const src = this.getAttribute('src');
      if (!src) return;
      const res = await fetch(src);
      if (src.endsWith('.rmxb')) {
        const loaded = await loadRmxb(await res.arrayBuffer());
        this.scene = loaded.scene;
      } else {
        this.scene = (await res.json()) as RmxScene;
      }
      const w = Number(this.getAttribute('width')) || this.scene.artboard.width;
      const h = Number(this.getAttribute('height')) || this.scene.artboard.height;
      this.canvas.width = this.scene.artboard.width;
      this.canvas.height = this.scene.artboard.height;
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      cancelAnimationFrame(this.raf);
      this.startLoop();
    }

    private startLoop(): void {
      const ctx = this.canvas.getContext('2d');
      if (!ctx || !this.scene) return;
      const scene = this.scene;
      const tick = () => {
        this.frame = (this.frame + 1) % 6000;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (const n of scene.nodes ?? []) {
          ctx.save();
          ctx.translate(n.x ?? 0, n.y ?? 0);
          if (n.type === 'rect' || n.type === 'ellipse') {
            ctx.beginPath();
            const nw = n.width ?? 0;
            const nh = n.height ?? 0;
            if (n.type === 'ellipse') ctx.ellipse(0, 0, nw / 2, nh / 2, 0, 0, Math.PI * 2);
            else ctx.roundRect(-nw / 2, -nh / 2, nw, nh, n.cornerRadius ?? 0);
            if (typeof n.fill === 'string') {
              ctx.fillStyle = toCss(n.fill);
              ctx.fill();
            }
          } else if (n.type === 'path' && n.d && typeof n.fill === 'string') {
            ctx.fillStyle = toCss(n.fill);
            ctx.fill(new Path2D(n.d));
          }
          ctx.restore();
        }
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
  }

  customElements.define(tagName, RmxPlayerElement);
}
