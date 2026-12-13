/**
 * [INPUT]: Three.js、首屏画布、指针和系统动效偏好。
 * [OUTPUT]: 绘制经典取景图标和声波，提供暂停及静帧回退。
 * [POS]: 首屏可选增强。app.js 在正文可用后按需加载。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
	AdditiveBlending,
	BufferGeometry,
	ExtrudeGeometry,
	Float32BufferAttribute,
	Group,
	Mesh,
	PerspectiveCamera,
	Points,
	Scene,
	ShaderMaterial,
	Shape,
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
	layer(square(0.95), 0.45, -0.2, 0.15, 0.045, 1);
	layer(square(0.977), 0.475, -0.08, 0.024, 0.024, 0);
	layer(square(0.962), 0.455, -0.018, 0.09, 0.043, 1);
	layer(square(0.957), 0.452, 0.072, 0.028, 0.045, 0);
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
			float y=a+.21*sin(x*1.55-t+f*4.)-.38+q*.54;
			y+=.35*sin(x*.9)+pow(position.z,9.)*q*.9;
			energy=(.58+.72*pow(1.-abs(2.*q),3.)+.5*pow(position.z,8.))*(.77+.23*sin(x*3.-t+q*2.));
			gl_PointSize=(1.+1.25*position.z)*resolution;
			gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,-.58+q*.45,1.);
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
	const logo = makeLogo();
	const clock = { value: 0 };
	const wave = makeWave(clock);
	scene.add(logo, wave);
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
	function draw() {
		const t = clock.value;
		rx += (x - rx) * 0.11;
		ry += (y - ry) * 0.11;
		logo.rotation.set(
			0.255 + 0.065 * Math.cos(t * 0.8) + ry * 0.22,
			-0.48 + 0.096 * Math.sin(t * 0.53) + rx * 0.28,
			-0.21 + 0.045 * Math.sin(t * 0.61),
			"YXZ",
		);
		logo.position.y = 0.08 + 0.05 * Math.sin(t * 0.95);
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
		button.hidden = !enabled;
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
