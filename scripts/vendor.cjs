const { copyFileSync } = require('node:fs');

copyFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'vendor/supabase.min.js');
copyFileSync('node_modules/@supabase/supabase-js/LICENSE', 'vendor/SUPABASE-LICENSE');

for (const name of ['gsap', 'ScrollTrigger', 'Draggable', 'Flip', 'MotionPathPlugin']) {
  copyFileSync('node_modules/gsap/dist/' + name + '.min.js', 'vendor/' + name + '.min.js');
}
