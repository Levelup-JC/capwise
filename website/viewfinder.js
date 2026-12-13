/**
 * [INPUT]: Three.js、首屏画布、指针和系统动效偏好。
 * [OUTPUT]: 绘制灵录镜头、取景标和声波，提供暂停及静帧回退。
 * [POS]: 首屏可选增强。app.js 在正文可用后按需加载。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
	AdditiveBlending,
	BufferGeometry,
	CanvasTexture,
	DoubleSide,
	ExtrudeGeometry,
	Float32BufferAttribute,
	Group,
	LatheGeometry,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	PlaneGeometry,
	Points,
	Scene,
	ShaderMaterial,
	Shape,
	Vector2,
	WebGLRenderer,
} from "three";

const vertexShader = `
varying vec3 n, p, eye;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  n=normalize(normalMatrix*normal);
  p=position;
  eye=-mv.xyz;
  gl_Position=projectionMatrix*mv;
}`;
const fragmentShader = `
varying vec3 n, p, eye;
uniform float kind;
float stripe(float x,float w){return exp(-pow(abs(x)/w,2.));}
void main(){
  vec3 N=normalize(n);
  vec3 r=reflect(-normalize(eye),N);
  float brushed=fract(sin(dot(floor(p.xy*vec2(370.,970.)),vec2(12.9898,78.233)))*43758.5453)-.5;
  float t=r.y-.37*r.x;
  float strip=stripe(t-.67,.13)+.84*stripe(t+.55,.09)+.4*stripe(r.x+.94,.06);
  float hi=max(dot(N,normalize(vec3(-.48,.7,.56))),0.);
  float edge=pow(1.-abs(dot(N,normalize(eye))),2.);
  float red=stripe(r.y+.76,.24)*smoothstep(-.6,.8,r.x);
  float d=length(p.xy);
  float top=p.y-.7*p.x;
  vec3 metal=vec3(.97,.985,1.);
  vec3 c;
  if(kind<1.5){
    float v=.047+.028*hi+.045*max(top,0.)+.065*stripe(t-.72,.32);
    if(kind>.5)v=.068+.27*strip+.14*hi+.2*edge;
    c=metal*(v+brushed*.024+.17*edge+.16*strip);
    c+=vec3(.75,.055,.034)*(red*.64+.33*exp(-d*4.)+.16*max(-top-.5,0.));
  }else if(kind<2.5){
    float silver=.52+.24*hi+.25*stripe(t-.5,.4)+.37*strip+.1*top-.1*stripe(t+.04,.2);
    c=metal*(silver+.042*brushed+.15*edge);
    c+=vec3(.45,.044,.024)*(red+exp(-5.*d));
  }else{
    c=vec3(.97,.084,.102)+vec3(.11,.135,.11)*(hi+top*1.8)+strip*vec3(.2,.24,.19)+edge*.13;
  }
  gl_FragColor=vec4(c,1.);
}`;

function rounded(vertices, radius) {
	const shape = new Shape();
	const corner = (i, dir) => {
		const [x, y] = vertices[i];
		const [a, b] = vertices[(i + dir + vertices.length) % vertices.length];
		return [x + Math.sign(a - x) * radius, y + Math.sign(b - y) * radius];
	};
	shape.moveTo(...corner(0, -1));
	vertices.forEach(([x, y], i) => {
		if (i) shape.lineTo(...corner(i, -1));
		shape.quadraticCurveTo(x, y, ...corner(i, 1));
	});
	shape.closePath();
	return shape;
}
function makeLogo() {
	const body = new Group();
	function layer(points, r, z, depth, bevel, kind) {
		const geometry = new ExtrudeGeometry(rounded(points, r), {
			depth,
			bevelThickness: bevel,
			bevelSize: bevel,
			bevelSegments: 6,
			curveSegments: 12,
		});
		const material = new ShaderMaterial({
			vertexShader,
			fragmentShader,
			uniforms: { kind: { value: kind } },
		});
		const mesh = new Mesh(geometry, material);
		mesh.position.z = z;
		body.add(mesh);
	}
	const square = (w) => [
		[-w, w],
		[w, w],
		[w, -w],
		[-w, -w],
	];
	const corner = [
		[-0.655, 0.12],
		[-0.655, 0.424],
		[-0.424, 0.424],
		[-0.424, 0.655],
		[-0.12, 0.655],
		[-0.12, 0.346],
		[-0.346, 0.346],
		[-0.346, 0.12],
	];
	for (const x of [-1, 1])
		for (const y of [-1, 1]) {
			const points = corner.map(([a, b]) => [a * x, b * y]);
			layer(points, 0.022, 0.146, 0.051, 0.015, 2);
		}
	layer(square(0.126), 0.026, 0.146, 0.07, 0.016, 3);
	return body;
}

// ==== 车削金属与光圈 ====
const optics = `
varying vec3 n,p,eye;
uniform float kind,clock;
float line(float d,float width){return exp(-abs(d)/width);}
float band(float d,float width){return exp(-pow(abs(d)/width,2.));}
void main(){
 vec3 N=normalize(n), V=normalize(eye);
 vec3 R=reflect(-V,N);
 float a=atan(p.y,p.x), d=length(p.xy), t=clock*.45;
 float b=a+.14*sin(t);
 float white=band(sin(b+1.02),.34)+.48*band(sin(b-.15),.17);
 float ruby=band(sin(b-.82),.48);
 float grain=fract(sin(dot(floor(p.xy*1250.),vec2(23.11,78.23)))*7531.14)-.5;
 vec3 blue=vec3(.77,.86,1.), red=vec3(1.,.028,.016);
 vec3 c;
 if(kind<5.){
   float rim=pow(1.-abs(dot(N,V)),2.);
   float soft=band(R.y-.35*R.x-.72,.18)+.48*band(R.y-.45*R.x+.55,.08);
   float spec=soft*.68+rim*.32;
   float thread=.5+.5*cos(d*610.);
   float teeth=.5+.5*sin(a*172.);
   float shine=kind==1.?1.:.18;
   c=vec3(.042)+blue*(.06*white+shine*(.22*white+spec)+.024*thread);
   c+=red*(.062+shine*.74)*ruby*(.5+rim+soft);
   if(kind==2.) c*=.38+pow(teeth,4.)*1.28;
   if(kind==3.) c=red*(.66+white*.34)+vec3(1.,.37,.18)*spec;
   if(kind==4.) c*=.42;
   c+=grain*.029;
 }else{
   vec2 uv=p.xy/.96;
   float r=length(uv);
   float glass=pow(r,4.);
   float arc=fract((a+sin(r*1.85)*.65+t*.17)*1.59155);
   float blades=(1.-smoothstep(.53,.85,r))*smoothstep(.38,.44,r);
   c=vec3(.014,.012,.034)+blue*(.02+.053*white)*glass;
   c+=(vec3(.12,.055,.103)*(.26+arc*.65)+blue*(line(arc,.022)*.15))*blades;
   c+=red*(.46*line(r,.31)+.13*line(r-.44,.08)+line(r-.79,.045)*.35)*(.18+ruby);
   for(int j=0;j<6;j++){
     float f=float(j);
     float l=abs(r-.91+f*.035);
     c+=mix(red,blue,.22)*(line(l,.003)*.41+line(l,.012)*.14)*(.16+white+ruby*.62);
   }
   vec2 v=uv+vec2(.17*V.x,.2*V.y);
   float h=length(v-vec2(-.02,.02));
   float glint=band(v.x+.36,.31)*smoothstep(.1,.32,v.y);
   c+=blue*(line(h-.72,.054)*.78+line(h-.65,.024)*.35+line(h-.68,.16)*.29)*glint;
   c+=vec3(.21,.25,.49)*band(v.y-.5-.5*v.x,.25)*band(v.x+.44,.44);
   c+=vec3(1.,.08,.055)*(line(h-.85,.015)+.35*line(h-.78,.075))*band(v.y+.62,.32)*smoothstep(-.3,.1,v.x);
   c+=vec3(.52,.16,.92)*band(v.y+.36+.27*v.x,.055)*band(v.x-.42,.24);
   c+=red*line(r,.21)*.61+vec3(1.,.21,.08)*line(uv.y,.006)*line(uv.x,.45)*.34;
   c*=1.-.8*smoothstep(.947,1.,r);
 }
 gl_FragColor=vec4(c,1.);
}`;

function engraving() {
	const plate = document.createElement("canvas");
	plate.width = plate.height = 1536;
	const ctx = plate.getContext("2d");
	ctx.translate(768, 768);
	for (let i = 0; i < 180; i++) {
		ctx.fillStyle =
			i % 15 === 0 ? "#ff342a" : i % 5 === 0 ? "#c0c2c6" : "#74757b";
		ctx.fillRect(-1, -691, i % 5 === 0 ? 4 : 2, i % 5 === 0 ? 23 : 10);
		ctx.rotate(Math.PI / 90);
	}
	function arc(text, center, size, step, reverse = false) {
		ctx.save();
		ctx.textAlign = "center";
		ctx.font = `bold ${size}px Helvetica,Arial,sans-serif`;
		ctx.rotate(center - ((text.length - 1) * step) / 2);
		for (const letter of text) {
			ctx.fillStyle = letter === "●" ? "#ff3730" : "#e3e2e6";
			ctx.fillText(letter, 0, reverse ? 641 : -614);
			ctx.rotate(step);
		}
		ctx.restore();
	}
	arc("CAPWISE", 0, 49, 0.076);
	arc("SCREEN   ●   STUDIO", 0, 28, -0.05, true);
	arc("●  REC", Math.PI / 2, 28, 0.047);
	arc("01   /   24", -Math.PI / 2, 24, 0.038);
	const map = new CanvasTexture(plate);
	map.anisotropy = 4;
	const marks = new Mesh(
		new PlaneGeometry(2.6, 2.6),
		new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
	);
	marks.position.z = 0.428;
	return marks;
}
function buildLens(clock) {
	const body = new Group();
	const back = new Group(),
		focus = new Group(),
		front = new Group();
	body.add(back, focus, front);
	const materials = new Map();
	function ring(group, kind, ...points) {
		const profile = points.map(([r, z]) => new Vector2(r, z));
		const geometry = new LatheGeometry(profile, 256).rotateX(Math.PI / 2);
		if (!materials.has(kind))
			materials.set(
				kind,
				new ShaderMaterial({
					vertexShader,
					fragmentShader: optics,
					side: DoubleSide,
					uniforms: { kind: { value: kind }, clock },
				}),
			);
		group.add(new Mesh(geometry, materials.get(kind)));
	}
	function band(group, kind, r, z, width) {
		ring(
			group,
			kind,
			[r - 0.055, z],
			[r - 0.007, z],
			[r, z + 0.008],
			[r, z + width - 0.008],
			[r - 0.007, z + width],
			[r - 0.055, z + width],
		);
	}
	ring(
		back,
		4,
		[0, -0.82],
		[1.04, -0.82],
		[1.06, -0.77],
		[1.06, 0.03],
		[0, 0.03],
	);
	band(back, 1, 1.12, -0.82, 0.055);
	band(back, 2, 1.105, -0.76, 0.22);
	band(back, 3, 1.13, -0.535, 0.025);
	band(back, 1, 1.16, -0.5, 0.052);
	ring(
		focus,
		0,
		[1.03, -0.44],
		[1.2, -0.44],
		[1.21, -0.4],
		[1.21, -0.02],
		[0.85, 0.06],
		[0.85, -0.44],
		[1.03, -0.44],
	);
	band(focus, 1, 1.235, -0.43, 0.047);
	band(focus, 2, 1.25, -0.38, 0.31);
	band(focus, 1, 1.235, -0.064, 0.035);
	ring(
		front,
		0,
		[0.93, -0.02],
		[1.22, -0.02],
		[1.243, 0.02],
		[1.243, 0.365],
		[1.203, 0.42],
		[0.956, 0.42],
		[0.925, 0.395],
		[0.92, -0.02],
	);
	band(front, 3, 1.257, 0.05, 0.052);
	band(front, 1, 1.253, 0.11, 0.023);
	band(front, 2, 1.25, 0.153, 0.125);
	band(front, 1, 1.254, 0.29, 0.024);
	ring(
		front,
		1,
		[1.241, 0.34],
		[1.25, 0.373],
		[1.237, 0.409],
		[1.201, 0.425],
		[1.19, 0.42],
	);
	for (let i = 0; i < 4; i++)
		band(front, 1, 0.974 - i * 0.014, 0.395 - i * 0.025, 0.02);
	const marks = engraving();
	front.add(marks);
	const glass = new Group();
	body.add(glass);
	ring(
		glass,
		5,
		...Array.from({ length: 55 }, (_, i) => {
			const r = i / 54;
			return [0.957 * r, 0.408 - 0.122 * r * r];
		}),
	);
	const logo = makeLogo();
	logo.scale.setScalar(0.554);
	logo.position.z = 0.347;
	glass.add(logo);
	return { body, marks, focus, front, glass, back };
}

function makeWave(clock) {
	const geometry = new BufferGeometry();
	const vertices = [];
	for (let i = 0; i < 82; i++)
		for (let j = 0; j < 520; j++)
			vertices.push(
				(j / 519) * 7.6 - 3.8,
				i / 81,
				Math.abs(Math.sin(i * 47 + j * 458.71) * 3941) % 1,
			);
	geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
	const material = new ShaderMaterial({
		transparent: true,
		blending: AdditiveBlending,
		depthWrite: false,
		uniforms: { clock, resolution: { value: 1 } },
		vertexShader: `
		uniform float clock,resolution;
		varying float energy;
		void main(){
			float x=position.x;
			float f=position.y;
			float q=f-.5;
			float t=clock*.32;
			float a=sin(x*2.4+q*3.+t)*.26+.12*sin(x*4.4-q*2.-t);
			float y=a+.21*sin(x*1.55-t+f*4.)-.16+q*.54;
			y+=.35*sin(x*.9)+pow(position.z,9.)*q*.9;
			energy=(.58+.72*pow(1.-abs(2.*q),3.)+.5*pow(position.z,8.))*(.77+.23*sin(x*3.-t+q*2.));
			gl_PointSize=(1.+1.25*position.z)*resolution;
			gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,-1.62+q*.45,1.);
		}`,
		fragmentShader: `
		varying float energy;
		void main(){
			float alpha=1.-smoothstep(.2,.5,length(gl_PointCoord-.5));
			gl_FragColor=vec4(1.,.085+.17*energy,.055+.14*energy,alpha*energy);
		}`,
	});
	const wave = new Points(geometry, material);
	wave.frustumCulled = false;
	return wave;
}

export function mount(canvas) {
	const context = canvas.getContext("webgl2", {
		alpha: true,
		antialias: true,
		powerPreference: "low-power",
	});
	if (!context) return;
	const renderer = new WebGLRenderer({
		canvas,
		context,
		alpha: true,
		antialias: true,
	});
	const scene = new Scene();
	const camera = new PerspectiveCamera(37, 1, 0.1, 30);
	camera.position.z = 5;

	const clock = { value: 0 };
	const wave = makeWave(clock);
	const { body, marks, focus, front, glass, back } = buildLens(clock);
	scene.add(body, wave);
	const hero = canvas.closest(".hero");
	const button = hero.querySelector(".motion");
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	let x = 0,
		y = 0,
		rx = 0,
		ry = 0,
		frame = 0,
		last = 0,
		visible = false,
		paused = false;
	let spread = 0,
		opened = false;
	const toggle = hero.querySelector(".explode");
	toggle.addEventListener("click", () => {
		opened = !opened;
		toggle.setAttribute("aria-pressed", String(opened));
		toggle.querySelector("span").textContent = opened ? "合拢镜头" : "拆解镜头";
		if (paused) button.click();
	});
	function draw() {
		const t = clock.value;
		const travel = Math.min(
			1,
			Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight),
		);
		rx += (x - rx) * 0.11;
		ry += (y - ry) * 0.11;
		spread += ((opened ? 1 : 0) - spread) * 0.102;
		body.rotation.set(
			0.23 + 0.043 * Math.cos(t * 0.8) + ry * 0.38,
			-0.55 +
				0.088 * Math.sin(t * 0.53) +
				rx * 0.33 -
				spread * 0.53 +
				travel * 0.38,
			0,
			"YXZ",
		);
		body.position.set(
			0.065,
			0.035 + 0.033 * Math.sin(t * 0.95),
			-0.32 - spread * 0.53,
		);
		marks.rotation.z = 0.1 * Math.sin(t * 0.65) - spread * 0.43 + travel * 0.75;
		focus.rotation.z = -0.11 * t + spread + travel * 1.6;
		front.position.z = spread * 0.65;
		glass.position.z = spread * 1.51;
		back.position.z = -spread * 0.87;
		focus.position.z = -spread * 0.18;
		renderer.render(scene, camera);
	}
	function animate(now) {
		frame = requestAnimationFrame(animate);
		if (now - last < 32) return;
		clock.value += Math.min(50, now - last) / 1000;
		last = now;
		draw();
	}
	function sync() {
		cancelAnimationFrame(frame);
		const enabled = !motion.matches && !context.isContextLost();
		canvas.hidden = !enabled;
		toggle.hidden = button.hidden = !enabled;
		if (enabled && visible && !paused && !document.hidden)
			frame = requestAnimationFrame(animate);
	}
	function resize() {
		const h = canvas.parentElement.clientHeight,
			w = h * 1.8;
		const ratio = Math.min(devicePixelRatio, 2, 1800 / w);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		renderer.setPixelRatio(ratio);
		renderer.setSize(w, h, false);
		wave.material.uniforms.resolution.value = ratio;
		draw();
	}
	resize();
	new ResizeObserver(resize).observe(canvas.parentElement);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(canvas);
	hero.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse") return;
		const box = canvas.getBoundingClientRect();
		x = Math.max(
			-1,
			Math.min(1, ((e.clientX - box.left - box.width / 2) * 2) / box.height),
		);
		y = (e.clientY - box.top) / box.height - 0.5;
	});
	hero.addEventListener("pointerleave", () => {
		x = 0;
		y = 0;
	});
	button.addEventListener("click", () => {
		paused = !paused;
		button.setAttribute("aria-label", paused ? "播放动效" : "暂停动效");
		button
			.querySelector("use")
			.setAttribute("href", paused ? "#i-play" : "#i-pause");
		sync();
	});
	motion.addEventListener("change", sync);
	document.addEventListener("visibilitychange", sync);
	canvas.addEventListener("webglcontextlost", sync);
	canvas.addEventListener("webglcontextrestored", () => {
		resize();
		sync();
	});
	sync();
}
