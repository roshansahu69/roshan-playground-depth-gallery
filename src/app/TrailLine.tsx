import { Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'

const POINTS_COUNT = 60;
const SPARKLES_COUNT = 7;

export const TrailLine = ({ scroll }: { scroll: any }) => {
    const size = useThree((state) => state.size)
    const isMobile = size.width < 768

    const curve = useMemo(() => {
        const xOffset = isMobile ? 2.5 : 4.5;
        const xOffsetLast = isMobile ? 2.3 : 4.2; // Keep proportional ratio for the last coordinate
        
        const pathPoints: [number, number, number][] = [
            [0, -2.5, 0.5],   // Camera start Z
            [-xOffset, -1.5, -5],  // Passes through the lower half of Image 0
            [xOffset, -0.5, -10], // Passes through the lower half of Image 1
            [-xOffset, 0, -15], // Passes through the lower half of Image 2
            [xOffset, -0.5, -20],  // Passes through the lower half of Image 3
            [-xOffsetLast, -1, -25] // Passes through the lower half of Image 4
        ];

        return new THREE.CatmullRomCurve3(
            pathPoints.map(p => new THREE.Vector3(p[0], p[1], p[2])),
            false,
            'centripetal'
        );
    }, [isMobile]);

    const lineRef = useRef<any>(null);
    const sparklesRef = useRef<THREE.Group>(null);

    // Flat position array for direct GPU instanced buffer updates
    const flatPositions = useRef(
        new Float32Array(
            Array.from({ length: POINTS_COUNT + 1 }, () => [0, -0.8, 0.5]).flat()
        )
    );

    // Immutable points array passed as props to Drei's Line to initialize its size
    const dummyPoints = useRef<[number, number, number][]>(
        Array.from({ length: POINTS_COUNT + 1 }, () => [0, -0.8, 0.5])
    );

    // Initialize individual sparkles offsets, base sizes, and phases
    const particlePhases = useRef<number[]>(
        Array.from({ length: SPARKLES_COUNT }, () => Math.random() * Math.PI * 2)
    );
    const particleOffsets = useRef<THREE.Vector3[]>(
        Array.from({ length: SPARKLES_COUNT }, () => new THREE.Vector3(
            (Math.random() - 0.5) * 0.4,
            (Math.random() - 0.5) * 0.4,
            (Math.random() - 0.5) * 0.4
        ))
    );
    const particleBaseScales = useRef<number[]>(
        Array.from({ length: SPARKLES_COUNT }, () => 0.02 + Math.random() * 0.04)
    );

    useFrame((state) => {
        const progress = scroll.offset;

        // 1. Calculate dynamic thickness based on scroll progress
        const startWidth = 8.0;
        const endWidth = 1.0;
        const currentLineWidth = startWidth - progress * (startWidth - endWidth);

        // Continuously enforce depth properties and linewidth directly on material
        if (lineRef.current && lineRef.current.material) {
            const mat = lineRef.current.material;
            if (mat.depthTest !== true) mat.depthTest = true;
            if (mat.depthWrite !== true) mat.depthWrite = true;
            if (mat.depthFunc !== THREE.LessDepth) mat.depthFunc = THREE.LessDepth;
            if (mat.linewidth !== currentLineWidth) mat.linewidth = currentLineWidth;
        }

        if (lineRef.current && lineRef.current.renderOrder !== 100) {
            lineRef.current.renderOrder = 100;
        }

        // 2. Calculate dynamic segment length (collapsing at scroll boundaries)
        const L = 0.25; // max length
        const startEase = 0.15;
        const endEase = 0.15;
        let len = L;
        if (progress < startEase) {
            len = L * (progress / startEase);
        } else if (progress > 1.0 - endEase) {
            len = L * ((1.0 - progress) / endEase);
        }

        const cameraGap = 0.03;
        let tStart = progress + cameraGap;
        let tEnd = tStart + len;

        // Clamp values to curve bounds
        if (tEnd > 1.0) {
            tEnd = 1.0;
            tStart = Math.max(0.0, 1.0 - len);
        }
        if (tStart > 1.0) {
            tStart = 1.0;
        }

        // 3. Update line geometry buffer imperatively (zero React state updates)
        const positions = flatPositions.current;
        for (let i = 0; i <= POINTS_COUNT; i++) {
            const t = tStart + (i / POINTS_COUNT) * (tEnd - tStart);
            const point = curve.getPointAt(t);
            const idx = i * 3;
            positions[idx] = point.x;
            positions[idx + 1] = point.y;
            positions[idx + 2] = point.z;
        }

        if (lineRef.current) {
            lineRef.current.geometry.setPositions(positions);
            lineRef.current.computeLineDistances();
        }

        // 4. Update sparkles around the head of the trail
        if (sparklesRef.current) {
            const time = state.clock.getElapsedTime();
            const lengthRatio = len / L;

            // Head of the trail is the last point in the buffer
            const hX = positions[POINTS_COUNT * 3];
            const hY = positions[POINTS_COUNT * 3 + 1];
            const hZ = positions[POINTS_COUNT * 3 + 2];

            sparklesRef.current.children.forEach((child, i) => {
                if (child instanceof THREE.Mesh) {
                    const offset = particleOffsets.current[i];
                    const baseScale = particleBaseScales.current[i];
                    const phase = particlePhases.current[i];

                    // Soft orbit and drift
                    const driftX = Math.sin(time * 3 + phase) * 0.03;
                    const driftY = Math.cos(time * 4 + phase) * 0.03;
                    const driftZ = Math.sin(time * 2 + phase) * 0.03;

                    child.position.set(
                        hX + offset.x + driftX,
                        hY + offset.y + driftY,
                        hZ + offset.z + driftZ
                    );

                    // Flickering scale effect, dynamically scaled down when the segment collapses
                    const flicker = 0.5 + Math.sin(time * 12 + phase) * 0.5;
                    const finalScale = baseScale * flicker * lengthRatio;
                    child.scale.setScalar(finalScale);

                    // Enforce sparkles material properties to render on top
                    const mat = child.material as THREE.MeshBasicMaterial;
                    if (mat) {
                        if (mat.depthTest !== false) mat.depthTest = false;
                        if (mat.depthWrite !== false) mat.depthWrite = false;
                    }
                }
            });
        }
    });

    return (
        <>
            <Line
                ref={lineRef}
                key="#ffffff"
                points={dummyPoints.current}
                color="#ffffff"
                lineWidth={8.0}
                transparent
                opacity={0.2}
                depthTest={true}
                depthWrite={true}
                depthFunc={THREE.LessDepth}
                renderOrder={100}
            />
            <group ref={sparklesRef}>
                {Array.from({ length: SPARKLES_COUNT }).map((_, i) => (
                    <mesh key={i} renderOrder={101}>
                        <sphereGeometry args={[1, 6, 6]} />
                        <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
                    </mesh>
                ))}
            </group>
        </>
    );
};
