import { describe, expect, it } from 'vitest';
import { resolvePbUrl } from './pb-url.ts';

describe('resolvePbUrl', () => {
	it('vide → même origine', () => {
		expect(resolvePbUrl('', '192.168.1.20', false)).toBe('/');
	});
	it('sur le PC, garde 127.0.0.1', () => {
		expect(resolvePbUrl('http://127.0.0.1:8090', 'localhost', false)).toBe('http://127.0.0.1:8090');
	});
	it('sur le téléphone en Wi-Fi, vise le PC', () => {
		expect(resolvePbUrl('http://127.0.0.1:8090', '192.168.1.20', false)).toBe(
			'http://192.168.1.20:8090'
		);
	});
	it('ne touche jamais une vraie adresse', () => {
		expect(resolvePbUrl('https://kine.exemple.fr', '192.168.1.20', false)).toBe(
			'https://kine.exemple.fr'
		);
	});
	it("ne touche rien dans l'app native", () => {
		expect(resolvePbUrl('http://127.0.0.1:8090', 'localhost', true)).toBe('http://127.0.0.1:8090');
		expect(resolvePbUrl('http://localhost:8090', '10.0.2.2', true)).toBe('http://localhost:8090');
	});
});
