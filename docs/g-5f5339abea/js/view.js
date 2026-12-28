// 画面の向き。スマホを縦に持っていても、ゲーム全体を90度まわして横画面で見せる
// 端末が横になったら、まわすのをやめて普通に表示する。w, h はゲームから見た画面の大きさ
{
  const root = document.documentElement, coarse = { matches: matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/.test(navigator.userAgent) };
  const view = window.view = {
    w: innerWidth, h: innerHeight, rot: false,
    fit() {
      const touch = coarse.matches || document.body?.classList.contains('touch'), W = innerWidth, H = innerHeight;
      view.rot = touch && H > W; view.w = view.rot ? H : W; view.h = view.rot ? W : H;
      root.classList.toggle('rot', view.rot); root.classList.toggle('land', view.w >= view.h); root.classList.toggle('short', view.h <= 460);
      for (const [k, v] of [['--W', view.w], ['--H', view.h], ['--vw', view.w / 100], ['--vh', view.h / 100]]) root.style.setProperty(k, v + 'px');
    },
    x: e => view.rot ? e.clientY : e.clientX,
    y: e => view.rot ? innerWidth - e.clientX : e.clientY,
    // できる端末（主にAndroid）では全画面にして、本当に横向きに固定する
    async lock() {
      if (!coarse.matches || !screen.orientation?.lock) return;
      try { if (!document.fullscreenElement) await root.requestFullscreen?.({ navigationUI: 'hide' }); } catch { }
      try { await screen.orientation.lock('landscape'); } catch { }
    },
  };
  view.fit(); addEventListener('resize', view.fit); addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 250));
}
