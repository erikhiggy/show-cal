import type { Show } from '../api/client';

export type Tab = 'schedule' | 'calendar' | 'shows' | 'search';

const tabs: { id: Tab; label: string }[] = [
	{ id: 'schedule', label: 'Schedule' },
	{ id: 'calendar', label: 'Calendar' },
	{ id: 'shows', label: 'Shows' },
	{ id: 'search', label: 'Search' }
];

export function BottomNav({ tab, onTabChange }: { tab: Tab; onTabChange: (t: Tab) => void }) {
	return (
		<nav
			aria-label="Main navigation"
			className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white md:hidden"
		>
			<div role="tablist" className="flex h-16">
				{tabs.map((t) => (
					<button
						key={t.id}
						type="button"
						role="tab"
						id={`tab-${t.id}`}
						aria-selected={tab === t.id}
						aria-controls={`tabpanel-${t.id}`}
						className={`flex flex-1 items-center justify-center text-xs font-medium transition-colors ${
							tab === t.id ? 'text-primary-500' : 'text-gray-400 hover:text-gray-600'
						}`}
						onClick={() => onTabChange(t.id)}
					>
						{t.label}
					</button>
				))}
			</div>
		</nav>
	);
}

export function Sidebar({ shows, onSearchClick }: { shows: Show[]; onSearchClick: () => void }) {
	return (
		<aside className="hidden w-72 shrink-0 flex-col border-r border-gray-200 bg-white md:flex">
			<div className="flex h-14 items-center justify-between border-b border-gray-200 px-4">
				<span className="text-base font-bold tracking-tight text-primary-500">show-cal</span>
				<button
					type="button"
					className="rounded-lg px-2 py-1 text-sm text-gray-400 hover:bg-gray-100 hover:text-gray-600"
					onClick={onSearchClick}
				>
					Search
				</button>
			</div>
			<ul className="flex-1 divide-y divide-gray-100 overflow-y-auto">
				{shows.map((s) => (
					<li key={s.id} className="px-4 py-3">
						<p className="truncate text-sm font-medium text-gray-900">{s.name}</p>
						<p className="text-xs text-gray-400">{s.network ?? s.platform ?? s.status}</p>
					</li>
				))}
			</ul>
		</aside>
	);
}
