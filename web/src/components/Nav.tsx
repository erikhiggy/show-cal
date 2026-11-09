import { useRef, type KeyboardEvent } from 'react';
import type { Show } from '../api/client';
import { nextTabIndex } from '../lib/tabs';
import { ShowsView } from './ShowsView';

export type Tab = 'schedule' | 'calendar' | 'shows' | 'search';

interface TabItem {
	id: Tab;
	label: string;
}

const SCHEDULE: TabItem = { id: 'schedule', label: 'Schedule' };
const CALENDAR: TabItem = { id: 'calendar', label: 'Calendar' };
const SHOWS: TabItem = { id: 'shows', label: 'Shows' };
const SEARCH: TabItem = { id: 'search', label: 'Search' };

/** Phone: everything lives in the bottom bar. */
export const MOBILE_TABS = [SCHEDULE, CALENDAR, SHOWS, SEARCH];
/** Desktop: the sidebar already lists shows, so there is no Shows tab. */
export const DESKTOP_TABS = [SCHEDULE, CALENDAR, SEARCH];

/**
 * An ARIA tablist with the standard keyboard behaviour: only the selected tab is in
 * the tab order, and the arrow keys / Home / End move between tabs (activating them).
 */
function TabList({
	tabs,
	value,
	onChange,
	className,
	tabClassName
}: {
	tabs: TabItem[];
	value: Tab;
	onChange: (tab: Tab, viaKeyboard: boolean) => void;
	className: string;
	tabClassName: (selected: boolean) => string;
}) {
	const refs = useRef<(HTMLButtonElement | null)[]>([]);

	const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		const next = nextTabIndex(
			e.key,
			tabs.findIndex((t) => t.id === value),
			tabs.length
		);
		if (next === null) return;
		e.preventDefault();
		onChange(tabs[next]!.id, true);
		refs.current[next]?.focus();
	};

	return (
		<div role="tablist" className={className} onKeyDown={onKeyDown}>
			{tabs.map((t, i) => {
				const selected = t.id === value;
				return (
					<button
						key={t.id}
						ref={(el) => {
							refs.current[i] = el;
						}}
						type="button"
						role="tab"
						id={`tab-${t.id}`}
						aria-selected={selected}
						aria-controls={selected ? `tabpanel-${t.id}` : undefined}
						tabIndex={selected ? 0 : -1}
						className={tabClassName(selected)}
						onClick={() => onChange(t.id, false)}
					>
						{t.label}
					</button>
				);
			})}
		</div>
	);
}

type OnTabChange = (tab: Tab, viaKeyboard: boolean) => void;

export function BottomNav({ tab, onTabChange }: { tab: Tab; onTabChange: OnTabChange }) {
	return (
		<nav
			aria-label="Main navigation"
			className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white"
		>
			<TabList
				tabs={MOBILE_TABS}
				value={tab}
				onChange={onTabChange}
				className="flex h-16"
				tabClassName={(selected) =>
					`flex flex-1 items-center justify-center text-xs font-medium transition-colors ${
						selected ? 'text-primary-500' : 'text-gray-400 hover:text-gray-600'
					}`
				}
			/>
		</nav>
	);
}

/** Desktop tab bar above the content, level with the sidebar's header. */
export function TopTabs({ tab, onTabChange }: { tab: Tab; onTabChange: OnTabChange }) {
	return (
		<nav aria-label="Main navigation" className="shrink-0 border-b border-gray-200 bg-white px-4">
			<TabList
				tabs={DESKTOP_TABS}
				value={tab}
				onChange={onTabChange}
				className="flex h-14 items-center gap-1"
				tabClassName={(selected) =>
					`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
						selected
							? 'bg-primary-50 text-primary-700'
							: 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
					}`
				}
			/>
		</nav>
	);
}

export function Sidebar({
	shows,
	failed,
	onSearchClick
}: {
	shows: Show[] | undefined;
	failed: boolean;
	onSearchClick: () => void;
}) {
	return (
		<aside className="flex w-72 shrink-0 flex-col border-r border-gray-200 bg-white">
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
			<div className="flex-1 overflow-y-auto">
				<ShowsView shows={shows} failed={failed} />
			</div>
		</aside>
	);
}
