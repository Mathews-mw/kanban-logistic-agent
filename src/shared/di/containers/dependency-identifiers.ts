export const DEPENDENCY_IDENTIFIERS = {
	SCALE_CLIENT: 'ScaleClient',
} as const;

export type DependencyIdentifiers = (typeof DEPENDENCY_IDENTIFIERS)[keyof typeof DEPENDENCY_IDENTIFIERS];
