/**
 * Le contrôle qualité des clips détecte-t-il bien chaque défaut ? Clips de synthèse, un défaut
 * à la fois (et un clip propre qui ne doit rien signaler).
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BODY, buildClip, upHoldDown, type ClipSpec, type FramePose } from '../clip-builder.ts';
import { ARMS_RELAXED, limb } from '../clips/common.ts';
import { checkClip, type QcInput } from './clip-qc.ts';
import { anatomicalAngles } from './joint-angles.ts';
import { limitFor } from './joint-limits.ts';

const run = (spec: ClipSpec, extra: Partial<QcInput> = {}) => {
	const { clip, props } = buildClip(spec);
	return checkClip({ slug: spec.slug, clip, props, ...extra });
};
const checks = (r: ReturnType<typeof checkClip>, severity?: string) =>
	r.defects.filter((d) => !severity || d.severity === severity).map((d) => d.check);

/** Debout, le bras gauche monte doucement devant à 60° : rien à signaler. */
const clean: ClipSpec = {
	slug: 'propre',
	duration: 3,
	frame: (p): FramePose => ({
		bones: { ...ARMS_RELAXED, upperarm_l: [-60 * upHoldDown(p, 0.3, 0.2), 0, 6] }
	})
};

describe('contrôle qualité des clips', () => {
	it('un clip propre ne signale aucun défaut', () => {
		const r = run(clean);
		expect(r.defects).toEqual([]);
		expect(r.metrics.leftActivity).toBeGreaterThan(50);
	});

	it('pénétration du sol : le corps descend sous le sol pendant la répétition', () => {
		const r = run({
			slug: 'sol',
			duration: 3,
			frame: (p) => ({ bones: {}, pelvis: [0, 0.95 - 0.05 * upHoldDown(p, 0.3, 0.2), 0] })
		});
		const d = r.defects.find((x) => x.check === 'sol');
		expect(d?.severity).toBe('grave');
		expect(d!.value).toBeGreaterThan(4);
	});

	it('glissement : le bassin avance sans pied bloqué → les pieds glissent ; déclaré → accepté', () => {
		const spec: ClipSpec = {
			slug: 'glisse',
			duration: 3,
			frame: (p) => ({ bones: {}, pelvis: [0, 0.95, 0.1 * upHoldDown(p, 0.3, 0.2)] })
		};
		const r = run(spec);
		expect(r.defects.some((d) => d.check === 'glissement' && d.subject.startsWith('foot_'))).toBe(
			true
		);
		const declared = run(spec, {
			notes: { slides: [{ bones: ['foot_l', 'ball_l', 'foot_r', 'ball_r'], reason: 'test' }] }
		});
		expect(checks(declared)).not.toContain('glissement');
	});

	it('pied bloqué (lock) : le genou plie, le pied ne glisse pas', () => {
		const r = run({
			slug: 'squat',
			duration: 3,
			frame: (p) => {
				const k = upHoldDown(p, 0.3, 0.2);
				return {
					bones: { thigh_l: [-30 * k, 0, 0], thigh_r: [-30 * k, 0, 0] },
					pelvis: [0, 0.95 - 0.08 * k, -0.04 * k],
					lock: { foot_l: [0, 0, 0], foot_r: [0, 0, 0] }
				};
			}
		});
		expect(checks(r)).not.toContain('glissement');
	});

	it('amplitude : hyperextension du genou et flexion de hanche excessive', () => {
		const r = run({
			slug: 'amplitude',
			duration: 3,
			frame: (p) => {
				const k = upHoldDown(p, 0.3, 0.2);
				return {
					body: BODY.supine,
					pelvis: [0, 0.1, 0],
					bones: { thigh_l: [-140 * k, 0, 0], calf_r: [-15 * k, 0, 0] }
				};
			}
		});
		const subjects = r.defects.filter((d) => d.check === 'amplitude').map((d) => d.subject);
		expect(subjects).toContain('Hanche — flexion gauche');
		expect(subjects).toContain('Genou — hyperextension droit(e)');
	});

	it('saut : un os qui change de pose en une image', () => {
		const r = run({
			slug: 'saut',
			duration: 3,
			frame: (p) => ({ bones: { upperarm_l: [p > 0.5 && p < 0.8 ? -80 : 0, 0, 0] } })
		});
		const d = r.defects.find((x) => x.check === 'a-coup' && x.subject.startsWith('upperarm_l'));
		expect(d?.severity).toBe('grave');
	});

	it('boucle : la dernière image ne reprend pas la première', () => {
		const times = [0, 1, 2];
		const q0 = new THREE.Quaternion();
		const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.5);
		const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1);
		const clip = new THREE.AnimationClip('boucle', 2, [
			new THREE.QuaternionKeyframeTrack('upperarm_l.quaternion', times, [
				...q0.toArray(),
				...q1.toArray(),
				...q2.toArray()
			])
		]);
		const r = checkClip({ slug: 'boucle', clip, props: [] });
		expect(checks(r, 'grave')).toContain('boucle');
	});

	it('côté : un exercice d’un seul côté animé à droite est signalé, sauf exception déclarée', () => {
		const spec: ClipSpec = {
			slug: 'droite',
			duration: 3,
			frame: (p) => ({
				bones: { ...ARMS_RELAXED, upperarm_r: [-60 * upHoldDown(p, 0.3, 0.2), 0, -6] }
			})
		};
		expect(checks(run(spec), 'grave')).toContain('cote');
		expect(checks(run(spec, { notes: { rightSideMoves: 'appui gauche' } }))).not.toContain('cote');
	});

	it('matériel : le corps traverse la chaise', () => {
		const r = run({
			...clean,
			slug: 'chaise',
			props: (at) => [{ kind: 'chair', position: [0, 0, at('pelvis').z], height: 0.6 }]
		});
		expect(r.defects.some((d) => d.check === 'materiel' && d.severity === 'grave')).toBe(true);
	});

	it('interpénétration : le bras gauche rentre dans le thorax', () => {
		const r = run({
			slug: 'thorax',
			duration: 3,
			frame: (p) => ({ bones: { upperarm_l: [0, 0, -40 * upHoldDown(p, 0.3, 0.2)] } })
		});
		expect(r.defects.some((d) => d.check === 'interpenetration' && d.severity === 'grave')).toBe(
			true
		);
	});
});

describe('angles anatomiques', () => {
	const q = (deg: readonly [number, number, number]) =>
		new THREE.Quaternion().setFromEuler(
			new THREE.Euler(...(deg.map((d) => (d * Math.PI) / 180) as [number, number, number]))
		);
	const angles = (bones: Record<string, readonly [number, number, number]>) => {
		const out = new Map<string, number>();
		for (const s of anatomicalAngles((b) => q(bones[b] ?? [0, 0, 0])))
			out.set(`${s.motion}|${s.side ?? ''}`, s.value);
		return out;
	};

	it('hanche : flexion, abduction et rotation externe, gauche comme droite', () => {
		const a = angles({ thigh_l: limb(-90, 20, 30), thigh_r: limb(-90, -20, -30) });
		for (const s of ['l', 'r']) {
			expect(a.get(`hip.flexion|${s}`)).toBeCloseTo(90, 0);
			expect(a.get(`hip.abduction|${s}`)).toBeCloseTo(20, 0);
			expect(a.get(`hip.external|${s}`)).toBeCloseTo(30, 0);
		}
	});

	it('épaule : abduction 90° + avant-bras vers le haut = rotation externe 90°', () => {
		const a = angles({ upperarm_l: limb(0, 90, 90) });
		expect(a.get('shoulder.elevation|l')).toBeCloseTo(90, 0);
		expect(a.get('shoulder.external|l')).toBeCloseTo(90, 0);
	});

	it('épaule : bras en arrière = extension ; coude et genou en charnière', () => {
		const a = angles({ upperarm_r: [40, 0, 0], lowerarm_r: [-100, 0, 0], calf_l: [60, 0, 0] });
		expect(a.get('shoulder.extension|r')).toBeCloseTo(40, 0);
		expect(a.get('elbow.flexion|r')).toBeCloseTo(100, 0);
		expect(a.get('knee.flexion|l')).toBeCloseTo(60, 0);
	});

	it('cheville : bord externe du pied qui monte = éversion, gauche comme droite', () => {
		// Pied gauche (+X = dehors) : +Z lève le bord externe ; pied droit : symétrique.
		const ev = angles({ foot_l: [0, 0, 20], foot_r: [0, 0, -20] });
		const inv = angles({ foot_l: [0, 0, -20], foot_r: [0, 0, 20] });
		for (const s of ['l', 'r']) {
			expect(ev.get(`ankle.eversion|${s}`)).toBeCloseTo(20, 0);
			expect(inv.get(`ankle.inversion|${s}`)).toBeCloseTo(20, 0);
		}
	});

	it('bornes : la cheville en appui a la borne « en charge », l’hyperextension jamais assouplie', () => {
		const sinceContact = new Map([['foot_l', 0]]);
		const ctx = { stretch: false, sinceContact };
		expect(limitFor('ankle.dorsiflexion', 'l', ctx)?.max).toBe(40);
		expect(limitFor('ankle.dorsiflexion', 'r', ctx)?.max).toBe(20);
		expect(limitFor('knee.hyperextension', 'l', { ...ctx, stretch: true })?.max).toBe(5);
		expect(limitFor('hip.flexion', 'l', { stretch: true, sinceContact: new Map() })?.max).toBe(140);
		// Pied qui vient de quitter le sol : la borne revient à l'amplitude active en 0,25 s.
		const lifted = (since: number) =>
			limitFor('ankle.dorsiflexion', 'l', {
				stretch: false,
				sinceContact: new Map([['foot_l', since]])
			})?.max;
		expect(lifted(0.125)).toBe(30);
		expect(lifted(0.3)).toBe(20);
	});

	it('bornes : poignet paume au sol 85° en charge (Mullerpatan 2019), 70° libre', () => {
		const ctx = (bone: string) => ({ stretch: false, sinceContact: new Map([[bone, 0]]) });
		expect(limitFor('wrist.extension', 'l', ctx('hand_l'))?.max).toBe(85);
		expect(limitFor('wrist.extension', 'r', ctx('hand_l'))?.max).toBe(70);
		expect(limitFor('wrist.flexion', 'l', ctx('hand_l'))?.max).toBe(100);
	});
});
