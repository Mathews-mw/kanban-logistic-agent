import { container } from 'tsyringe';

import { DependencyIdentifiers } from './dependency-identifiers';

import { ScaleClient } from '@/services/scale-client/scale-client';

console.info('register dependencies');

function registerSingleton<T>(identifier: DependencyIdentifiers, implementation: new (...args: any[]) => T) {
	container.registerSingleton(identifier, implementation);
}

registerSingleton('ScaleClient', ScaleClient);
