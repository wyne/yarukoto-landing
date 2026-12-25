// The lake behind the page. One full-screen shader paints it, and scrolling is
// its clock: the hero is sunset, the page after it is night, and the last
// section is morning. Each section asks for a veil (data-veil) that dims the
// picture so its words stay easy to read.
//
// Under Reduce Motion the water and sky hold still, and only the scroll moves
// the light. Without WebGL the page keeps its CSS dusk gradient.
(function () {
  var canvas = document.querySelector('[data-lake]');
  var veil = document.querySelector('[data-lake-veil]');
  var hero = document.querySelector('[data-hero]');
  var copy = hero && hero.firstElementChild;
  var firstNight = document.querySelector('#views');
  var morning = document.querySelector('[data-morning]');
  if (!canvas || !veil || !hero || !firstNight || !morning) return;
  var flock = document.querySelector('.flock');
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-veil]'));
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var FRAGMENT = [
    'precision highp float;',
    'uniform vec2 R;uniform float M,T,N,L;',
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(vec2(i,7.)),h(vec2(i+1.,7.)),f);}',
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+3.1;a*=.5;}return s;}',
    'float ridge(float x,float r){float a=.55,s=0.;for(int i=0;i<5;i++){s+=a*n1(x);x=x*2.1+r;a*=.42;}return s;}',
    // Sunset, twilight, night.
    'vec3 hour(vec3 a,vec3 b,vec3 c){return N<.5?mix(a,b,N*2.):mix(b,c,N*2.-1.);}',
    'void main(){',
    ' vec2 u=gl_FragCoord.xy/R;float as=R.x/R.y;float x=(u.x-.5)*as,H=.24,y=u.y-H,d=0.;bool water=y<0.;',
    // Below the horizon the same picture is read upside down, through ripples that widen toward the viewer.
    ' if(water){d=-y/H;float k=1./(.06+d);x+=(n2(vec2(x*2.45*k,k*9.+d*20.-T*.7))-.5)*.05*(.25+d);y=-y*1.12+(n2(vec2(x*4.,k*14.+d*22.-T))-.5)*.03*d;}',
    ' vec3 top=hour(vec3(.13,.20,.42),vec3(.09,.11,.32),vec3(.025,.055,.14));',
    ' vec3 mid=hour(vec3(.76,.36,.40),vec3(.42,.27,.47),vec3(.075,.14,.28));',
    ' vec3 low=hour(vec3(1.,.78,.50),vec3(.93,.52,.44),vec3(.20,.33,.47));',
    ' float s=y/(1.-H);vec3 col=s<.38?mix(low,mid,smoothstep(0.,.38,s)):mix(mid,top,smoothstep(.38,.86,s));',
    ' float cloud=fb(vec2(x*1.3+T*.012,y*7.));col+=(low-col)*smoothstep(.5,.85,cloud)*.42*(1.-smoothstep(.1,.75,s));',
    ' float tall=step(as,1.),bx=mix(.30*as,.13,tall),r=mix(.11,.075,tall);vec2 q=vec2(x,y);',
    ' vec2 g=floor(q*62.);float st=h(g);vec2 f=fract(q*62.)-.5;',
    ' col+=step(.972,st)*smoothstep(.17,0.,length(f))*(.5+.5*sin(T*1.4+st*900.))*smoothstep(.45,1.,N)*smoothstep(.12,.5,s);',
    ' float sun=length(q-vec2(bx-.02*M,mix(.225,.135,tall)-N*.5));',
    ' col+=vec3(1.,.55,.25)*exp(-sun*4.5)*.55*(1.-N);if(!water)col=mix(col,vec3(1.,.93,.78),smoothstep(r+.0015,r-.0015,sun));',
    ' float moon=length(q-vec2(bx-.02*M,-.25+N*mix(.88,.86,tall)+L*.5));',
    ' col+=vec3(.75,.72,.5)*exp(-moon*5.)*.4*N;col=mix(col,vec3(.95,.90,.74)-.12*fb(q*13.),smoothstep(r*.82+.0015,r*.82-.0015,moon)*smoothstep(.2,.6,N));',
    // Five ridges, far to near, each with a thread of gold along its crest.
    ' for(int i=0;i<5;i++){float fi=float(i),z=fi/4.;',
    '  float hx=x*(1.15+z*.75)+fi*7.3+M*(.012+.05*z);',
    '  float e=ridge(hx*1.5,fi+1.7)*(.42-.075*fi)-.035+.02*(1.-z);',
    '  vec3 far=mix(low,mid,.62),near=hour(vec3(.16,.13,.27),vec3(.10,.09,.23),vec3(.018,.045,.105));',
    '  vec3 c=mix(far,near,pow(z,.72)*.93+.05)*(.95+.1*n2(vec2(x*42.,y*20.+fi*9.)));',
    '  c=mix(c,mix(low,mid,.25),smoothstep(e,e-.17,y)*(.66-.42*z));',
    '  col=mix(col,c,smoothstep(.0016,-.0016,y-e));',
    '  float w=.0011+.0018*n1(x*7.+fi*4.),gold=smoothstep(w,0.,abs(y-e))*smoothstep(.32,.62,n1(x*3.1+fi*5.));',
    '  col=mix(col,vec3(1.,.80,.46),gold*(.42+.3*N));}',
    ' float mist=fb(vec2(x*1.1-T*.022,y*8.+2.));col=mix(col,mix(low,mid,.15),smoothstep(.36,.8,mist)*smoothstep(.17,0.,y)*.55);',
    ' if(water){col=mix(col,hour(vec3(.24,.19,.36),vec3(.13,.12,.29),vec3(.02,.05,.12)),.30+.45*d);',
    '  float gx=(u.x-.5)*as-bx,glint=exp(-gx*gx*(24.-12.*d))*smoothstep(.55,.80,n2(vec2(u.x*as*22.,7./(.05+d)+d*34.-T*1.1)));',
    '  col+=mix(vec3(1.,.70,.40),vec3(.86,.78,.52),N)*glint*.85*(1.-d*.55);}',
    // A little grain keeps the sky from banding.
    ' col+=(h(gl_FragCoord.xy+fract(T))-.5)*.035;gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  var at = null;
  function shader(program, type, source) {
    var s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  function build() {
    var program = gl.createProgram();
    shader(program, gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    shader(program, gl.FRAGMENT_SHADER, FRAGMENT);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    return {
      R: gl.getUniformLocation(program, 'R'),
      M: gl.getUniformLocation(program, 'M'),
      T: gl.getUniformLocation(program, 'T'),
      N: gl.getUniformLocation(program, 'N'),
      L: gl.getUniformLocation(program, 'L')
    };
  }
  if (gl) at = build();
  canvas.hidden = !at;
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); at = null; canvas.hidden = true; });
  canvas.addEventListener('webglcontextrestored', function () { at = build(); canvas.hidden = !at; size(); wake(); });

  // Drawn at up to 1.5x, and at less on a machine that can't keep up.
  var scale = 1;
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, 1.5) * scale;
    canvas.width = Math.round(canvas.clientWidth * d);
    canvas.height = Math.round(canvas.clientHeight * d);
    if (at) gl.viewport(0, 0, canvas.width, canvas.height);
  }

  var night = 0, dim = 0, lift = 0, pointer = 0, lean = 0;
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  function targets() {
    var vh = window.innerHeight, middle = vh * 0.55, want = 0;
    sections.forEach(function (el) {
      if (el.getBoundingClientRect().top < middle) want = parseFloat(el.getAttribute('data-veil'));
    });
    var dusk = clamp(window.scrollY / (vh * 0.95));
    // The sun waits until the closing words have passed the place where it comes up.
    var dawn = clamp((vh * 0.65 - morning.getBoundingClientRect().top) / (vh * 0.65));
    // Once the first scene is over the moon climbs out of the picture, clear of the text.
    var climb = clamp(1.4 - firstNight.getBoundingClientRect().bottom / (vh * 0.8));
    return { night: Math.min(dusk, 1 - dawn), dim: want, lift: climb };
  }

  var frame = 0, last = 0, slow = 0, counted = 0;
  function draw(t) {
    frame = 0;
    var want = targets();
    night += (want.night - night) * (still ? 1 : 0.1);
    lift += (want.lift - lift) * (still ? 1 : 0.07);
    dim += (want.dim - dim) * (still ? 1 : 0.07);
    lean += (pointer - lean) * 0.04;
    var gone = clamp(window.scrollY / (window.innerHeight * 0.45));
    copy.style.opacity = 1 - gone;
    copy.style.visibility = gone === 1 ? 'hidden' : '';
    veil.style.opacity = dim;
    flock.style.opacity = 1 - clamp(dim * 3);
    var settled = Math.abs(want.night - night) < 0.002 && Math.abs(want.dim - dim) < 0.004 && Math.abs(want.lift - lift) < 0.004;
    if (at) {
      gl.uniform2f(at.R, canvas.width, canvas.height);
      gl.uniform1f(at.M, lean);
      gl.uniform1f(at.T, still ? 20 : 20 + t / 1000);
      gl.uniform1f(at.N, night);
      gl.uniform1f(at.L, lift);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (still) return;
    // Forty slow frames in a row's worth of evidence, then draw fewer pixels.
    if (last && t - last < 200) {
      slow += t - last;
      if (++counted === 40) {
        if (slow / counted > 24 && scale > 0.45) { scale *= 0.75; size(); }
        slow = counted = 0;
      }
    }
    last = t;
    // Behind a heavy veil the ripples can't be seen, so the lake rests until the next scroll.
    if (settled && dim > 0.4) { last = 0; return; }
    wake();
  }
  function wake() { if (!frame) frame = requestAnimationFrame(draw); }

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { size(); wake(); });
  if (!still) window.addEventListener('pointermove', function (e) { pointer = e.clientX / window.innerWidth * 2 - 1; }, { passive: true });
  size();
  var start = targets();
  night = start.night;
  dim = start.dim;
  lift = start.lift;
  wake();
})();
