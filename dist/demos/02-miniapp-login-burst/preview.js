const loginEffect = module.exports;
const canvas = document.querySelector('canvas');
const caption = document.querySelector('#caption');
const button = document.querySelector('#play');

function loadImage(src) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

button.addEventListener('click', async () => {
  button.disabled = true;
  caption.textContent = '';
  try {
    const [mark, squirrel] = await Promise.all([
      loadImage('./source/src/components/LoginSuccessEffect/brand.png'),
      loadImage('./source/src/assets/icons/default-avatar.png'),
    ]);
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const context = canvas.getContext('2d');
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    await new Promise(resolve => {
      const start = performance.now();
      function frame(now) {
        const elapsed = now - start;
        const state = loginEffect.render(context, { mark, squirrel }, elapsed, width, height);
        const label = state.status ? '登录成功' : '';
        if (caption.textContent !== label) caption.textContent = label;
        if (elapsed < loginEffect.DURATION) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    button.textContent = '重播登录动效';
  } catch {
    caption.textContent = '动效素材读取失败';
  } finally {
    button.disabled = false;
  }
});
