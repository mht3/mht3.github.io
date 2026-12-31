// Scroll, pause or seek without changing the underlying links to the paper figures.
(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function ramp(t, start, end) {
    const p = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return p * p * (3 - 2 * p);
  }

  function flow(ctx, layers, t) {
    // Figure 1 is drawn on a 1125 × 480 artboard. Each strip in the WebP
    // contains a group of the original PDF objects, with empty rows omitted.
    const { width, height } = ctx.canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(1.6, 0, 0, 1.6, 0, (height - 768) / 2);
    function strip(row, y, h, opacity = 1, left = 0, right = 1125) {
      if (opacity <= 0 || left >= right) return;
      ctx.globalAlpha = opacity;
      ctx.drawImage(layers, left * 1.6, row * 1.6, (right - left) * 1.6, h * 1.6,
        left, y, right - left, h);
      ctx.globalAlpha = 1;
    }

    const clean = ramp(t, .4, 1.9);
    const prediction = ramp(t, 2.45, 3.95);
    const tube = ramp(t, 4.35, 5.55);
    const perturbed = ramp(t, 6, 7.5);
    const ensemble = ramp(t, 8.5, 9.85);

    strip(0, 0, 480);
    strip(480, 40, 380, ramp(t, 9.55, 10.4));
    strip(1560, 110, 240, 1, 80, 80 + 670 * ensemble);
    if (tube > 0) {
      // Expand around the sloping first-order path, keeping its center fixed.
      ctx.save();
      ctx.transform(1, -.111 * (1 - tube), 0, tube, 0, 257.9 * (1 - tube));
      strip(860, 120, 130);
      ctx.restore();
    }

    // Trace the paths in the illustration. The moving markers are schematic.
    function trace(p, row, y, h, endX, endY, color, curve = 0) {
      if (p === 0) return;
      const x = 119.4 + (endX - 119.4) * p;
      strip(row, y, h, 1, 0, p === 1 ? 725 : x);
      if (p === 1) return;
      const cy = 244.64 + (endY - 244.64) * p + curve * p * (1 - p);
      ctx.beginPath();
      ctx.arc(x, cy, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    }
    trace(clean, 990, 230, 170, 699.93, 327.16, '#59636b');
    strip(990, 230, 170, ramp(t, 1.9, 2.25), 725);
    trace(prediction, 1160, 170, 90, 711.18, 179, '#be921f');
    trace(perturbed, 1250, 75, 180, 711.18, 134.4, '#cd7079', 46.6);
    strip(1250, 75, 180, ramp(t, 7.5, 7.85), 725);
    strip(1430, 170, 130, 1, 0, 200);
    strip(1430, 170, 130, ramp(t, 7.5, 8), 200);

    if (t < .4) return 'Start from a shared noise sample';
    if (t < 2.45) return 'Follow the clean trajectory';
    if (t < 4.35) return 'Make the first-order prediction';
    if (t < 6) return 'Bound the prediction error';
    if (t < 8.5) return 'Reveal the actual perturbed path';
    return 'Repeat over many noise samples';
  }

  // Empirical W₂ values from Table 9, evaluated at the same context shifts.
  // Figure 2 supplies camera views at 250 and 500 for both scenes.
  const magnitudes = [1, 5, 10, 25, 50, 100, 150, 250, 375, 500];
  const scenes = [
    {
      title: 'Black bowl', cleanY: 129, frameY: [125, 349],
      contrast: [.00047, .0024, .0047, .012, .024, .051, .085, .13, .16, .20],
      noise: [.0011, .0049, .0084, .013, .015, .041, .093, .25, .71, 1.20]
    },
    {
      title: 'Cream cheese', cleanY: 602, frameY: [598, 822],
      contrast: [.0011, .0054, .011, .028, .056, .12, .17, .29, .43, .54],
      noise: [.00064, .0031, .0058, .010, .013, .020, .033, .076, .17, .25]
    }
  ];

  function libero(ctx, figure, t) {
    const narrow = ctx.canvas.clientWidth < 550;
    const w = narrow ? 380 : 740;
    const rowHeight = narrow ? 376 : 230;
    if (ctx.canvas.width !== w * 2) {
      ctx.canvas.width = w * 2;
      ctx.canvas.height = rowHeight * 4;
    }
    const blue = '#166bac', orange = '#b54b15', ink = '#353e46';
    const transition = ramp(t, 3.4, 4.3);
    const index = transition < .5 ? 7 : 9;
    const shift = magnitudes[index];
    const progress = (ramp(t, 0, 1.15) + transition) / 2;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, w, 2 * rowHeight);
    ctx.textAlign = 'center';
    function label(text, x, y, color = ink, size = 16, bold = false) {
      ctx.fillStyle = color;
      ctx.font = (bold ? 'bold ' : '') + size + 'px "Noto Sans", sans-serif';
      ctx.fillText(text, x, y);
    }

    for (const scene of scenes) {
      label(scene.title, 190, 21, ink, 19, true);
      label('Clean', 62, 48);
      label('Contrast', 190, 48, blue, 16, true);
      label('Patch noise', 318, 48, orange, 16, true);
      ctx.drawImage(figure, 150, scene.cleanY, 425, 425, 2, 58, 120, 120);
      // The dashed box in the patch close-up is the original paper annotation.
      for (const frame of [0, 1]) {
        ctx.globalAlpha = frame ? transition : 1;
        ctx.drawImage(figure, 873, scene.frameY[frame], 211, 211, 130, 58, 120, 120);
        ctx.drawImage(figure, 1094, scene.frameY[frame], 211, 211, 258, 58, 120, 120);
      }
      ctx.globalAlpha = 1;
      label('Action shift (W₂)', 62, 199, ink, 14);
      label(scene.contrast[index].toFixed(2), 190, 199, blue, 17, true);
      label(scene.noise[index].toFixed(scene.noise[index] < .1 ? 3 : 2),
        318, 199, orange, 17, true);

      ctx.save();
      ctx.translate(narrow ? 48 : 439, narrow ? 214 : 0);
      const bottom = narrow ? 102 : 165;
      const top = narrow ? 8 : 32;
      const y = value => bottom - value / 1.2 * (bottom - top);
      if (!narrow) label('Action shift (W₂)', 142, 21, ink, 18, true);
      for (const value of [0, .6, 1.2]) {
        ctx.fillStyle = '#dae0e4';
        ctx.fillRect(0, y(value), 284, 1);
        label(value, -21, y(value) + 5, ink, 14);
      }
      for (const x of [0, 250, 500]) label(x, x / 500 * 284, bottom + 19, ink, 14);
      label('Context shift', 142, bottom + 37, ink, 15);
      ctx.beginPath();
      ctx.rect(-5, 0, 284 * progress + 10, bottom + 6);
      ctx.clip();
      for (const [values, color] of [[scene.contrast, blue], [scene.noise, orange]]) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = ctx.fillStyle = color;
        ctx.beginPath();
        magnitudes.forEach((x, i) => {
          if (i <= index || transition > 0) ctx.lineTo(x / 500 * 284, y(values[i]));
        });
        ctx.stroke();
        magnitudes.forEach((x, i) => {
          ctx.beginPath();
          ctx.arc(x / 500 * 284, y(values[i]), i === index ? 4.5 : 2.5, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
      ctx.restore();
      ctx.translate(0, rowHeight);
    }
    return 'Matched context shift of ' + shift;
  }

  const projections = document.createElement('canvas');
  function retention(display, layers, t, figure) {
    const narrow = display.canvas.clientWidth < 620;
    const w = narrow ? 950 : figure.naturalWidth;
    if (display.canvas.width !== w) {
      display.canvas.width = w;
      display.canvas.height = narrow ? 1100 : figure.naturalHeight;
    }
    if (narrow && projections.width !== figure.naturalWidth) {
      projections.width = figure.naturalWidth;
      projections.height = figure.naturalHeight;
    }
    const ctx = narrow ? projections.getContext('2d') : display;
    // Overwrite just the three projection windows with the corresponding
    // clean-only and clean-with-region layers from Figure 5.
    ctx.drawImage(figure, 0, 0);
    ctx.globalAlpha = 1 - ramp(t, 3.9, 5.2);
    ctx.drawImage(layers, 0, 325, 1270, 325, 700, 125, 1270, 325);
    ctx.globalAlpha = 1 - ramp(t, 1.45, 2.65);
    ctx.drawImage(layers, 0, 0, 1270, 325, 700, 125, 1270, 325);
    ctx.globalAlpha = 1 - ramp(t, 0, .85);
    ctx.drawImage(layers, 0, 650, 1270, 325, 700, 125, 1270, 325);
    ctx.fillStyle = 'white';
    ctx.globalAlpha = 1 - ramp(t, 5.85, 6.5);
    ctx.fillRect(880, 0, 900, 120);
    ctx.globalAlpha = 1;
    if (narrow) {
      // Reflow the four panels into two rows without resampling the points.
      display.clearRect(0, 0, 950, 1100);
      display.drawImage(projections, 875, 53, 920, 62, 15, 0, 920, 62);
      display.drawImage(projections, 110, 48, 454, 492, 15, 70, 454, 492);
      display.drawImage(projections, 564, 115, 472, 425, 469, 137, 472, 425);
      display.drawImage(projections, 1040, 115, 930, 425, 10, 581, 930, 425);
      display.drawImage(projections, 640, 585, 700, 85, 125, 1015, 700, 85);
    }
    if (t < 1.45) return 'Sample clean actions';
    if (t < 3.9) return 'Enclose about 95% of clean actions';
    if (t < 5.85) return 'Add the perturbed actions';
    return '94.4% retained · 82% lower bound';
  }

  async function setup(id, name, duration, draw) {
    const container = document.getElementById(id);
    const image = container.querySelector('img');
    const layers = id === 'libero' ? image : new Image();
    if (layers !== image) layers.src = id + '-layers.webp';
    image.loading = 'eager';
    await Promise.all([image.decode(), layers.decode()]);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = id === 'flow' ? 1800 : image.naturalWidth;
    canvas.height = Math.round(canvas.width * image.naturalHeight / image.naturalWidth);
    const controls = document.createElement('div');
    controls.className = 'controls';
    controls.innerHTML = '<button type="button"></button><input type="range" min="0" step="0.01"><span></span>';
    const [button, slider, label] = controls.children;
    slider.max = duration;
    slider.setAttribute('aria-label', name + ' animation position');
    let playing = !reducedMotion.matches;
    let visible = false;
    let time = playing ? 0 : duration;
    let frame, previous;

    function render() {
      const stage = draw(ctx, layers, time, image);
      slider.value = time;
      if (stage !== label.textContent) {
        label.textContent = stage;
        slider.setAttribute('aria-valuetext', stage);
      }
    }
    function tick(now) {
      if (previous === undefined) previous = now;
      if (now - previous >= 30) {
        time = (time + (now - previous) / 1000) % duration;
        previous = now;
        render();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = undefined;
      button.classList.toggle('playing', playing);
      button.title = (playing ? 'Pause ' : 'Play ') + name + ' animation';
      button.setAttribute('aria-label', button.title);
      if (playing && visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    button.onclick = () => {
      playing = !playing;
      if (playing && time === duration) time = 0;
      sync();
    };
    slider.oninput = () => {
      playing = false;
      time = slider.valueAsNumber;
      sync();
      render();
    };
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        playing = false;
        time = duration;
        render();
        sync();
      }
    });
    document.addEventListener('visibilitychange', sync);
    image.after(canvas);
    container.append(controls);
    if (id === 'libero') {
      const link = document.createElement('a');
      link.className = 'full-figure';
      link.href = image.src;
      link.textContent = 'View all six perturbations';
      container.append(link);
    }
    if (id !== 'flow') new ResizeObserver(render).observe(canvas);
    render();
    sync();
    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .25;
      sync();
    }, { threshold: .25 }).observe(container);
  }

  const animations = {
    flow: ['flow matching', 13, flow],
    libero: ['LIBERO comparison', 8, libero],
    retention: ['action retention', 9, retention]
  };
  const preload = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      preload.unobserve(target);
      setup(target.id, ...animations[target.id]).catch(() => {
        // Keep the linked static paper figure if a layer fails to load.
        target.querySelectorAll('canvas, .controls, .full-figure').forEach(el => el.remove());
      });
    }
  }, { rootMargin: '500px' });
  for (const id of Object.keys(animations)) preload.observe(document.getElementById(id));
})();
