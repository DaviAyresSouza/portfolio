(() => {
  const { gsap, ScrollTrigger, Draggable, Flip, MotionPathPlugin } = window;
  if (!gsap) return;
  gsap.registerPlugin(...[ScrollTrigger, Draggable, Flip, MotionPathPlugin].filter(Boolean));
})();
