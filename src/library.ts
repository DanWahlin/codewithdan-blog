import { getCollection, type CollectionEntry } from 'astro:content';
import { getExcerpt } from './utils/blog-helpers';
import { getReadingTime } from './utils/reading-time';

export const christmas = 'creating-a-christmas-projection-with-github-copilot';
export const buddy = 'building-agent-buddy-with-github-copilot';
export const gpu = 'how-i-cut-gpu-power-from-18-w-to-4-w-on-an-omarchy-macbook-pro-with-github-copilot-cli';
export const vps = 'how-i-turned-a-vps-into-an-always-on-ai-coding-server';
export const course = 'how-we-built-a-course-with-humans-in-the-loop-and-agents-in-the-workflow';
export const cli = 'github-copilot-cli-for-beginners';
export const app = 'github-copilot-app-for-beginners';
export const telegram = 'using-telegram-with-github-copilot-cli';
export const zing = 'point-click-ai-fixes-it-how-i-built-zingit-using-the-github-copilot-sdk';
export const docker = 'docker-for-developers-understanding-the-core-concepts';
type PathStep = [id: string, description: string, courseTitle?: string];
export const paths: { id: string; title: string; icon: string; steps: PathStep[] }[] = [
	{
		id: 'copilot',
		title: 'Learn GitHub Copilot',
		icon: 'terminal',
		steps: [
			[
				app,
				'Follow a project from a plan to a reviewed change in the GitHub Copilot desktop app.',
				'GitHub Copilot app for Beginners Course',
			],
			[cli, 'Run your first coding session in a terminal.'],
			[telegram, 'Send the CLI a task from your phone.'],
			[vps, 'Keep that session available when you close your laptop.'],
		],
	},
	{
		id: 'agents',
		title: 'Build an AI agent',
		icon: 'layers',
		steps: [
			[buddy, 'Tell when an agent needs your attention without opening a terminal.'],
			[zing, 'Build a visual feedback tool with the Copilot SDK.'],
			['ai-repo-of-the-week-mcp-for-beginners', 'Connect a model to external tools with MCP.'],
		],
	},
	{
		id: 'containers',
		title: 'Run apps in containers',
		icon: 'box',
		steps: [
			[docker, 'Learn how images, containers and volumes fit together.'],
			['containerizing-angular-with-docker', 'Package a web application with Docker.'],
			[
				'4-kubectl-commands-to-help-debug-pod-issues-in-kubernetes',
				'Find out why a pod is not working in Kubernetes.',
			],
		],
	},
];
const topics = [
	['GitHub Copilot', 'github-copilot copilot-app copilot-cli github-copilot-cli'],
	['AI & agents', 'ai mcp machine-learning artificial-intelligence agentic-workflows'],
	['Containers', 'docker containers kubernetes microservices'],
	[
		'Cloud & DevOps',
		'azure cloud devops automation github-actions microsoft-cloud microsoft-365 microsoft-graph',
	],
	['AngularJS', 'angularjs'],
	['Angular', 'angular angular-2'],
	['JavaScript & TypeScript', 'javascript typescript node-js es6 ecmascript6 rxjs'],
	['.NET', 'net asp-net-core asp-net asp-net-web-api'],
	['Beyond code', 'career music productivity mindfulness meditation'],
];
const intros: Record<string, string> = {
	[christmas]: 'I used GitHub Copilot and a photo of my house to simulate a Christmas projection.',
	[buddy]: 'See what happens when an AI coding agent needs your attention on a tiny screen.',
	[course]: 'Where did AI help us create a course, and what did we keep in human hands?',
	[gpu]: 'Follow the measurements that led me to switch the desktop renderer on my MacBook Pro.',
	[vps]: 'Keep a coding agent running after you close your laptop and reach it from your phone.',
	[cli]: 'Learn to review code, write tests and debug projects in the terminal with this free course.',
	[app]: 'Follow a project from a plan to a reviewed change in the GitHub Copilot desktop app.',
	[telegram]: 'Control a GitHub Copilot CLI session from your phone with Telegram.',
	[zing]: 'Point at a problem in a web page and send the context to a coding agent.',
	[docker]: 'Learn the core Docker concepts, then build an image and run a container.',
};
export const repos: Record<string, string> = {
	[app]: 'github/copilot-app-for-beginners',
	[cli]: 'github/copilot-cli-for-beginners',
	[buddy]: 'DanWahlin/agent-buddy',
	[zing]: 'DanWahlin/zingit',
};
const labels: Record<string, string> = {
	[buddy]: 'Hardware / AI agents',
	[course]: 'Behind the scenes',
	[gpu]: 'Linux / GitHub Copilot CLI',
	[vps]: 'AI agents / Infrastructure',
	[christmas]: 'GitHub Copilot / Creative coding',
	[app]: 'Free course',
	[cli]: 'Free course',
	[telegram]: 'GitHub Copilot CLI',
};
function describe(post: CollectionEntry<'blog'>) {
	const { id, data, body = '' } = post;
	const tags = data.tags || [];
	const keywords = new Set([...tags, ...(data.categories || [])]);
	const groups = topics
		.filter(([, terms]) => terms.split(' ').some((t) => keywords.has(t)))
		.map(([name]) => name);
	if (!groups.length) groups.push('More topics');
	const description =
		intros[id] ||
		getExcerpt(body.replace(/^---\s*$/gm, '').replace(/<script[\s\S]*?<\/script>/gi, ''), 160) ||
		data.title;
	return {
		id,
		post,
		title: data.title,
		date: data.date,
		year: data.date.getUTCFullYear(),
		tags,
		groups,
		description,
		label: labels[id] || groups[0],
		time: getReadingTime(body),
		url: `/${id}/`,
	};
}
export type Story = ReturnType<typeof describe>;
export async function library() {
	return (await getCollection('blog', (p) => !p.data.draft)).map(describe).sort((a, b) => +b.date - +a.date);
}
export const topicUrl = (topic: string) => '/archive/?topic=' + encodeURIComponent(topic);
export const tagUrl = (tag: string) => '/archive/?tag=' + encodeURIComponent(tag);
export function nextRead(story: Story, stories: Story[]) {
	const path = paths.find((path) => path.steps.some(([id]) => id === story.id));
	const step = path?.steps[path.steps.findIndex(([id]) => id === story.id) + 1];
	const suggested = step?.[0] ?? (story.id === christmas ? buddy : undefined);
	const related = stories.filter((s) => s.id !== story.id);
	const match =
		related.find((s) => s.id === suggested) ||
		related.find((s) => s.tags.some((t) => story.tags.includes(t))) ||
		related.find((s) => s.groups.includes(story.groups[0])) ||
		related[0];
	if (!match) return null;
	return { match, why: step && match.id === step[0] ? step[1] : match.description };
}
