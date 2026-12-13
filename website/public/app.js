/**
 * [INPUT]: 首页 DOM、媒体查询和可选的 3D 模块。
 * [OUTPUT]: 连接导航、章节跳转、实机图放大、页尾波形与安装提示。
 * [POS]: 官网交互入口。静态下载不依赖此文件。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
const scene = document.querySelector("[data-scene]");
if (
	!matchMedia("(prefers-reduced-motion: reduce)").matches &&
	!navigator.connection?.saveData &&
	window.WebGL2RenderingContext
) {
	import(scene.dataset.scene)
		.then(({ mount }) => mount(scene))
		.catch(() => {
			scene.hidden = true;
		});
}
const menu = document.querySelector(".menu");
function showMenu(open) {
	menu.setAttribute("aria-expanded", String(open));
	menu.setAttribute("aria-label", open ? "收起导航" : "展开导航");
	menu.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
	document.querySelector("#nav").classList.toggle("open", open);
}
menu.addEventListener("click", () => {
	const open = menu.getAttribute("aria-expanded") !== "true";
	showMenu(open);
	if (open) document.querySelector("#nav a").focus({ preventScroll: true });
});
document.querySelector(".site-header").addEventListener("focusout", (event) => {
	if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
		showMenu(false);
});
document.addEventListener("click", (e) => {
	if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
		showMenu(false);
		menu.focus();
	}
});
const demo = document.querySelector("#demo");
const video = demo.querySelector("video");
function playDemo(at = 0) {
	demo.showModal();
	video.currentTime = at;
	window.umami?.track("watch-demo");
	video.play().catch(() => {
		video.controls = true;
	});
}
for (const link of document.querySelectorAll("#watch,[data-seek]")) {
	link.addEventListener("click", (event) => {
		if (event.ctrlKey || event.metaKey || event.shiftKey) return;
		event.preventDefault();
		playDemo(Number(link.dataset.seek ?? 0));
	});
}
demo.addEventListener("close", () => {
	if (!demo.open) video.pause();
});

const tours = {
	editor: {
		image: "tracks.webp",
		title: "多轨时间线",
		description: "拖动音轨，让音乐、字幕和画面对齐。",
		alt: "灵录编辑器与多轨时间线",
	},
	captions: {
		image: "subs.webp",
		title: "双语字幕",
		description: "内容、翻译、样式各有入口，校对文字与调整外观互不打扰。",
		alt: "灵录字幕内容与双语视频预览的真实界面",
	},
	export: {
		image: "deliver.webp",
		title: "导出设置",
		description: "预览画面，选择格式、分辨率、帧率和画质。",
		alt: "灵录导出设置与视频预览",
	},
	demo: {
		image: "result.webp",
		title: "给教程配乐",
		description: "灵录导出的第 5 秒。下载工程，试试调整双语字幕、缩放和配乐。",
		alt: "灵录导出的演示片段，镜头拆解特写",
	},
};

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tabs = [...document.querySelectorAll("[data-tour]")];
const image = document.querySelector("#tour-image");
const title = document.querySelector("#tour-title");
const description = document.querySelector("#tour-description");
const panel = document.querySelector("#tour-panel");

function selectTour(tab, update = true) {
	const tour = tours[tab.dataset.tour];
	if (!tour) return;
	for (const item of tabs) {
		const selected = item === tab;
		item.setAttribute("aria-selected", String(selected));
		item.tabIndex = selected ? 0 : -1;
	}
	if (update) {
		const url = new URL(location.href);
		url.searchParams.set("view", tab.dataset.tour);
		history.replaceState(null, "", url);
	}
	if (update && !reduced.matches)
		panel.animate(
			[
				{ opacity: 0.7, transform: "translateY(6px)" },
				{ opacity: 1, transform: "none" },
			],
			{ duration: 320, easing: "ease-out" },
		);
	image.src = `/assets/${tour.image}`;
	image.alt = tour.alt;
	title.textContent = tour.title;
	document.querySelector("#enlarge-label").textContent =
		tab.dataset.tour === "demo" ? "播放成片 " : "放大查看 ";
	description.textContent = tour.description;
	panel.setAttribute("aria-labelledby", tab.id);
}

const initial = new URLSearchParams(location.search).get("view");
const active = tabs.find(
	(tab) => tab.dataset.tour === (initial === "assets" ? "export" : initial),
);
if (active) selectTour(active, false);

for (const [index, tab] of tabs.entries()) {
	tab.addEventListener("click", () => selectTour(tab));
	tab.addEventListener("keydown", (event) => {
		let next;
		if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
		if (event.key === "ArrowLeft")
			next = (index + tabs.length - 1) % tabs.length;
		if (event.key === "Home") next = 0;
		if (event.key === "End") next = tabs.length - 1;
		if (next === undefined) return;
		event.preventDefault();
		selectTour(tabs[next]);
		tabs[next].focus();
	});
}

image.addEventListener("click", () =>
	document.querySelector("#enlarge-screenshot").click(),
);
const supportDialog = document.querySelector("#support-dialog");
const supportTitle = document.querySelector("#support-title");
const supportImage = document.querySelector("#support-image");
const supportDescription = document.querySelector("#support-description");
for (const button of document.querySelectorAll("[data-modal]")) {
	button.addEventListener("click", () => {
		const reward = button.dataset.modal === "reward";
		supportTitle.textContent = reward
			? "喜欢灵录，请我喝杯咖啡"
			: "关注向阳乔木";
		supportImage.src = reward
			? "/assets/reward-qr.png"
			: "/assets/follow-qr.jpg";
		supportImage.alt = reward
			? "向阳乔木打赏二维码"
			: "向阳乔木推荐看公众号二维码";
		supportDescription.textContent = reward
			? "自愿支持，感谢你让开源创作继续。"
			: "微信公众号「向阳乔木推荐看」";
		supportDialog.showModal();
	});
}

// ==== 实机图逐点放大 ====
const viewer = document.querySelector("#image-dialog");
const large = document.querySelector("#large-screenshot");
const zoom = document.querySelector("#zoom");
const area = viewer.querySelector(".zoom-area");
function magnify(enabled, x = 0.5, y = 0.5) {
	viewer.classList.toggle("magnified", enabled);
	zoom.setAttribute("aria-pressed", String(enabled));
	zoom.textContent = enabled ? "适合窗口 －" : "查看细节 ＋";
	area.scrollLeft = area.scrollWidth * x - area.clientWidth / 2;
	area.scrollTop = area.scrollHeight * y - area.clientHeight / 2;
}
function inspect(source) {
	large.src = source.src;
	large.alt = source.alt;
	viewer.showModal();
	magnify(false);
}
large.addEventListener("click", (e) =>
	magnify(
		!viewer.classList.contains("magnified"),
		e.offsetX / large.width,
		e.offsetY / large.height,
	),
);
zoom.addEventListener("click", () =>
	magnify(!viewer.classList.contains("magnified")),
);
document.querySelector("#enlarge-screenshot").addEventListener("click", () => {
	if (panel.getAttribute("aria-labelledby") === "tour-tab-demo") playDemo();
	else inspect(image);
});
for (const link of document.querySelectorAll(".story-media")) {
	link.addEventListener("click", (e) => {
		if (e.ctrlKey || e.metaKey || e.shiftKey) return;
		e.preventDefault();
		inspect(link.querySelector("img"));
	});
}
for (const dialog of document.querySelectorAll("dialog")) {
	dialog
		.querySelector("[data-close-dialog]")
		.addEventListener("click", () => dialog.close());
	dialog.addEventListener("click", (event) => {
		if (event.target !== dialog) return;
		const rect = dialog.getBoundingClientRect();
		if (
			event.clientX < rect.left ||
			event.clientX > rect.right ||
			event.clientY < rect.top ||
			event.clientY > rect.bottom
		)
			dialog.close();
	});
}

document.querySelector("#copy-agent").addEventListener("click", async () => {
	const prompt = document.querySelector("#agent-prompt");
	const status = document.querySelector("#copy-status");
	try {
		await navigator.clipboard.writeText(prompt.textContent.trim());
		status.textContent = "已复制，粘贴给你的 Agent 即可。";
	} catch {
		const selection = window.getSelection();
		const range = document.createRange();
		range.selectNodeContents(prompt);
		selection.removeAllRanges();
		selection.addRange(range);
		status.textContent = "浏览器未允许自动复制，提示词已选中，请手动复制。";
	}
});

const presetCard = document.querySelector(".preset-card");
if (
	presetCard &&
	"IntersectionObserver" in window &&
	!matchMedia("(prefers-reduced-motion: reduce)").matches
) {
	const steps = [...presetCard.querySelectorAll(".preset-steps li")];
	presetCard.classList.add("is-armed");
	const observer = new IntersectionObserver(
		(entries) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			observer.disconnect();
			steps.forEach((step, index) => {
				setTimeout(() => step.classList.add("is-done"), 250 + index * 260);
			});
			setTimeout(
				() => presetCard.classList.add("is-complete"),
				250 + steps.length * 260,
			);
		},
		{ threshold: 0.45 },
	);
	observer.observe(presetCard);
}

// ==== 页尾的波形与播放头 ====
const outro = document.querySelector(".outro");
const signals = outro.querySelector(".signals");
const path = signals.firstElementChild;
for (let i = 1; i <= 34; i++) {
	const echo = path.cloneNode();
	echo.setAttribute(
		"transform",
		`translate(${-2 * i} ${i * 1.1}) skewX(${i * 0.95})`,
	);
	echo.setAttribute("opacity", String(0.72 - i * 0.019));
	signals.append(echo);
}
const head = outro.querySelector(".playhead");
function setHead(fraction) {
	head.setAttribute(
		"transform",
		`translate(${Math.round(1170 * fraction) + 15} 0)`,
	);
}
setHead(0.74);
outro.addEventListener("pointermove", (event) => {
	if (reduced.matches) return;
	const box = outro.getBoundingClientRect();
	setHead(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)));
});

if ("serviceWorker" in navigator && location.protocol === "https:") {
	navigator.serviceWorker.register("/sw.js").catch(() => {});
}
