import { initials } from '../lib/format';

/** Show artwork, or the show's initials on a tinted tile. Size via `className`. */
export function ShowThumb({ name, imageUrl, className }: { name: string; imageUrl: string | null; className: string }) {
	return (
		<div className={`shrink-0 overflow-hidden rounded-lg bg-gray-100 ${className}`}>
			{imageUrl ? (
				<img src={imageUrl} alt={name} className="h-full w-full object-cover" />
			) : (
				<div className="flex h-full w-full items-center justify-center bg-primary-100 text-sm font-bold text-primary-700">
					{initials(name)}
				</div>
			)}
		</div>
	);
}
