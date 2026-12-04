/* Cursor Personalitzat Premium per a Oria Records */

(function () {
  // Configuració del suavitzat (lerp) per a l'anell
  const lerp = (a, b, n) => (1 - n) * a + n * b;

  // Variables per a la posició actual i la posició del ratolí
  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;

  // Crear els elements del cursor dinàmicament
  const dot = document.createElement('div');
  const ring = document.createElement('div');
  dot.className = 'cursor-dot';
  ring.className = 'cursor-ring';
  document.body.appendChild(dot);
  document.body.appendChild(ring);

  // Activació funcional del cursor personalitzat
  document.documentElement.classList.add('custom-cursor-active');

  // Actualitzar la posició del ratolí
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Funció d'animació (60fps)
  function animate() {
    // El punt és instantani
    dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;

    // L'anell té lerp (0.15 és el factor de suavitzat)
    ringX = lerp(ringX, mouseX, 0.15);
    ringY = lerp(ringY, mouseY, 0.15);
    ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;

    requestAnimationFrame(animate);
  }

  // Inicialitzar l'animació
  requestAnimationFrame(animate);

  // Gestió de Hover sobre elements interactius
  const interactiveElements = 'a, button, input, select, textarea';
  
  function handleMouseEnter() {
    document.body.classList.add('cursor-active');
  }

  function handleMouseLeave() {
    document.body.classList.remove('cursor-active');
  }

  function addListeners() {
    const elements = document.querySelectorAll(interactiveElements);
    elements.forEach(el => {
      el.addEventListener('mouseenter', handleMouseEnter);
      el.addEventListener('mouseleave', handleMouseLeave);
    });
  }

  // Afegir listeners inicials
  addListeners();

  // Gestió de Clic
  window.addEventListener('mousedown', () => {
    document.body.classList.add('cursor-clicking');
  });

  window.addEventListener('mouseup', () => {
    document.body.classList.remove('cursor-clicking');
  });

  // Re-escanejar el DOM per a elements afegits dinàmicament (per exemple, les rcards a la home)
  const observer = new MutationObserver((mutations) => {
    addListeners();
  });

  observer.observe(document.body, { childList: true, subtree: true });

})();
