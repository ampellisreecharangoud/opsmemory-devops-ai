import React, { useEffect, useRef } from 'react';
import { ArrowRight, Play, Compass } from 'lucide-react';

interface HeroProps {
  kickerText: string;
  headline: string;
  subtitle: string;
  onLaunchDashboard: () => void;
  onTryDemo: () => void;
  onExploreHowItWorks: () => void;
  className?: string;
}

function useShaderBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return;
    const program = gl.createProgram();
    if (!program) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    };

    compile(
      gl.VERTEX_SHADER,
      `#version 300 es
      void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`
    );
    compile(gl.FRAGMENT_SHADER, opsMemoryShaderSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    gl.useProgram(program);
    const res = gl.getUniformLocation(program, 'resolution');
    const time = gl.getUniformLocation(program, 'time');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      (debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) ||
        ''
    );
    const isSoftwareGl = /SwiftShader|Software|llvmpipe|Mesa/i.test(rendererStr);

    let id = 0;
    let visible = true;
    let last = -100;

    function draw(now: number) {
      if (!visible || document.hidden) return;
      if (now - last >= 40 || motion.matches || isSoftwareGl) {
        gl!.uniform1f(time, 3.1 + now / 1200);
        gl!.drawArrays(gl!.TRIANGLES, 0, 3);
        last = now;
      }
      if (!motion.matches && !isSoftwareGl) {
        id = requestAnimationFrame(draw);
      }
    }

    const restart = () => {
      cancelAnimationFrame(id);
      last = -100;
      draw(performance.now());
    };

    const size = new ResizeObserver(() => {
      const maxDim = isSoftwareGl ? 320 : 1280;
      const scale = Math.min(1, maxDim / Math.max(canvas.clientWidth, canvas.clientHeight, 1));
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(res, canvas.width, canvas.height);
      restart();
    });

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    });

    size.observe(canvas);
    observer.observe(canvas);
    motion.addEventListener('change', restart);
    document.addEventListener('visibilitychange', restart);

    return () => {
      size.disconnect();
      observer.disconnect();
      motion.removeEventListener('change', restart);
      document.removeEventListener('visibilitychange', restart);
      cancelAnimationFrame(id);
      gl.deleteProgram(program);
    };
  }, []);

  return ref;
}

const Hero: React.FC<HeroProps> = ({
  kickerText,
  headline,
  subtitle,
  onLaunchDashboard,
  onTryDemo,
  onExploreHowItWorks,
  className = '',
}) => {
  const canvasRef = useShaderBackground();

  return (
    <section
      id="home"
      className={`hero-canvas-shell relative min-h-[88svh] w-full overflow-hidden flex items-center justify-center pt-28 pb-20 px-6 ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full opacity-90"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-4xl mx-auto text-center">
        <p className="font-mono text-xs sm:text-sm tracking-wide text-cyan-300/90 mb-5">
          {kickerText}
        </p>

        <h1
          className="font-display font-bold tracking-tight text-white mx-auto max-w-4xl leading-[1.08]"
          style={{ fontSize: 'clamp(2.35rem, 5.2vw, 4.15rem)', textWrap: 'balance' }}
        >
          {headline}
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {subtitle}
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onLaunchDashboard}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm sm:text-base whitespace-nowrap shrink-0 shadow-lg shadow-blue-950/50 cursor-pointer"
          >
            Launch Dashboard
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTryDemo}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900/80 hover:bg-slate-800/90 border border-cyan-400/35 hover:border-cyan-300/60 text-cyan-100 font-semibold text-sm sm:text-base whitespace-nowrap shrink-0 backdrop-blur-sm cursor-pointer"
          >
            <Play className="w-4 h-4 text-cyan-300" aria-hidden="true" />
            Try Interactive Demo
          </button>

          <button
            type="button"
            onClick={onExploreHowItWorks}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-slate-200 hover:text-white hover:bg-white/5 font-medium text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-violet-300" aria-hidden="true" />
            Explore How It Works
          </button>
        </div>
      </div>
    </section>
  );
};

// Adapted from original Matthias Hurrle (@atzedent) shader — re-tuned to dark navy, electric blue, cyan & subtle purple
const opsMemoryShaderSource = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 resolution;
uniform float time;
#define FC gl_FragCoord.xy
#define T time
#define R resolution
#define MN min(R.x,R.y)

float rnd(vec2 p) {
  p=fract(p*vec2(12.9898,78.233));
  p+=dot(p,p+34.56);
  return fract(p.x*p.y);
}
float noise(in vec2 p) {
  vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
  float a=rnd(i), b=rnd(i+vec2(1,0)), c=rnd(i+vec2(0,1)), d=rnd(i+1.);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float fbm(vec2 p) {
  float t=.0, a=1.; mat2 m=mat2(1.,-.5,.2,1.2);
  for (int i=0; i<5; i++) {
    t+=a*noise(p);
    p*=2.*m;
    a*=.5;
  }
  return t;
}
float clouds(vec2 p) {
  float d=1., t=.0;
  for (float i=.0; i<3.; i++) {
    float a=d*fbm(i*10.+p.x*.2+.2*(1.+i)*p.y+d+i*i+p);
    t=mix(t,d,a);
    d=a;
    p*=2./(i+1.);
  }
  return t;
}
void main(void) {
  vec2 uv=(FC-.5*R)/MN, st=uv*vec2(2,1);
  vec3 col=vec3(0.02, 0.032, 0.08);
  float bg=clouds(vec2(st.x+T*.35,-st.y));
  uv*=1.-.26*(sin(T*.18)*.5+.5);
  for (float i=1.; i<10.; i++) {
    uv+=.1*cos(i*vec2(.1+.01*i, .8)+i*i+T*.38+.1*uv.x);
    vec2 p=uv;
    float d=max(length(p), 0.04);
    vec3 accent = mix(vec3(0.14, 0.48, 0.96), vec3(0.13, 0.83, 0.93), fract(i*0.37));
    accent = mix(accent, vec3(0.55, 0.36, 0.96), 0.25*sin(i));
    col+=.0012/d*accent;
    float b=noise(i+p+bg*1.731);
    col+=.0016*b/max(length(max(p,vec2(b*p.x*.02,p.y))), 0.03)*vec3(0.22, 0.68, 0.98);
    col=mix(col, vec3(bg*.045, bg*.11, bg*.26), clamp(d, 0.0, 1.0));
  }
  O=vec4(col,1);
}`;

export default Hero;
