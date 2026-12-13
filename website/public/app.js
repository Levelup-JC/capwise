/**
 * [INPUT]: 首页 DOM、媒体查询和可选的 3D 模块。
 * [OUTPUT]: 提供导航、演示、截图、复制和弹窗交互。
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
document.querySelector("#watch").addEventListener("click", (e) => {
	if (e.ctrlKey || e.metaKey || e.shiftKey) return;
	e.preventDefault();
	demo.showModal();
	window.umami?.track("watch-demo");
	video.play().catch(() => {
		video.controls = true;
	});
});
demo.addEventListener("close", () => video.pause());

const tours = {
	editor: {
		image: "workbench.webp",
		title: "多轨时间线",
		description: "在同一条时间线上对齐画面、配音、音乐和字幕。",
		alt: "灵录编辑器与多轨时间线",
	},
	captions: {
		image: "captions.webp",
		title: "字幕不只是生成，还要改得顺、看得清。",
		description: "内容、翻译、样式各有入口，校对文字与调整外观互不打扰。",
		alt: "灵录字幕内容与双语视频预览的真实界面",
	},
	assets: {
		image: "assets.webp",
		title: "素材放进一个库，下次创作接着用。",
		description:
			"项目素材、共享素材与在线搜索分开管理，图片、音乐、视频各有位置。",
		alt: "灵录素材库与缩略图网格的真实界面",
	},
	demo: {
		image: "demo-frame.webp",
		title: "好看的工程，打开就能继续编辑。",
		description:
			"原生导出的演示画面。下载工程，亲手试试文字、双语字幕、缩放和配乐。",
		alt: "灵感成片演示工程的真实导出画面，不是应用界面截图",
	},
};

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
	image.src = `/assets/${tour.image}`;
	image.alt = tour.alt;
	title.textContent = tour.title;
	description.textContent = tour.description;
	panel.setAttribute("aria-labelledby", tab.id);
}

const initial = new URLSearchParams(location.search).get("view");
const active = tabs.find((tab) => tab.dataset.tour === initial);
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

document.querySelector("#enlarge-screenshot").addEventListener("click", () => {
	const large = document.querySelector("#large-screenshot");
	large.src = image.src;
	large.alt = image.alt;
	document.querySelector("#image-dialog").showModal();
});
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

if ("serviceWorker" in navigator && location.protocol === "https:") {
	navigator.serviceWorker.register("/sw.js").catch(() => {});
}
