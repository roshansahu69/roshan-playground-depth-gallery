import { useScroll, Image } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { TrailLine } from './TrailLine'

const planData = [{
    textureSrc: "/hand.jpg",
    x: -1.5,
    color: "#8A1F8E",
    backgroundColor: "#044AA3"
},
{
    textureSrc: "/flower.jpg",
    x: 1.5,
    color: "#173AB2",
    backgroundColor: "#535555"
},
{
    textureSrc: "/lotus.jpg",
    x: -1.5,
    color: "#556FF0",
    backgroundColor: "#D2B146"
},
{
    textureSrc: "/rose.jpg",
    x: 1.5,
    color: "#ED4DD2",
    backgroundColor: "#7C9DFF"
},
{
    textureSrc: "/bird.jpg",
    x: -1.5,
    color: "#361D4C",
    backgroundColor: "#080B08"
}]
const planGap = 5;

const centerColors = planData.map(data => new THREE.Color(data.color));
const edgeColors = planData.map(data => new THREE.Color(data.backgroundColor));

const tempCenterColor = new THREE.Color();
const tempEdgeColor = new THREE.Color();

export const Experience = ({ onIndexChange }: { onIndexChange?: (index: number) => void }) => {
    const scroll = useScroll()
    const size = useThree((state) => state.size)
    const isMobile = size.width < 768
    const groupRef = useRef<THREE.Group>(null)
    const lastIndex = useRef(-1)

    useFrame((state) => {
        const startZ = 0.5;
        const endZ = -20;
        state.camera.position.z = startZ + scroll.offset * (endZ - startZ);

        // scroll.delta is the damped scroll velocity (velocity automatically decays to 0 when stopped)
        const velocity = scroll.delta;

        // 1. Dynamic FOV stretch (warp effect) - Optimize to avoid unnecessary updateProjectionMatrix calls
        if (state.camera instanceof THREE.PerspectiveCamera) {
            const targetFov = 75 + Math.abs(velocity) * 80;
            if (Math.abs(state.camera.fov - targetFov) > 0.01) {
                state.camera.fov = targetFov;
                state.camera.updateProjectionMatrix();
            }
        }

        // 2. Dynamic group rotation/tilt and distance-based opacity fading
        if (groupRef.current) {
            groupRef.current.rotation.x = THREE.MathUtils.lerp(
                groupRef.current.rotation.x,
                velocity * 1.5,
                0.1
            );

            // Dynamically set image opacities based on distance from the camera
            groupRef.current.children.forEach((child, index) => {
                const imageZ = -planGap * (index + 1);
                const diff = state.camera.position.z - imageZ;

                let opacity = 0;
                if (diff > 0 && diff <= 10) {
                    if (diff <= 5) {
                        opacity = diff / 5; // Smoothly fade out as the camera gets very close and passes the image
                    } else if (diff <= 6) {
                        opacity = 1; // Fully visible
                    } else {
                        opacity = (10 - diff) / 4; // Fade in as the camera approaches the image
                    }
                }

                if (child instanceof THREE.Mesh) {
                    const material = child.material as THREE.ShaderMaterial;
                    if (material) {
                        if (!material.transparent) material.transparent = true;
                        if (material.opacity !== opacity) material.opacity = opacity;
                        if (material.depthWrite !== false) material.depthWrite = false; // Prevent images from writing to depth buffer
                    }

                    // Dynamic parallax effect towards mouse position
                    const data = planData[index];
                    if (data) {
                        const baseX = isMobile ? (data.x > 0 ? 0.5 : -0.5) : data.x;
                        const parallaxStrength = 0.5;
                        const targetX = baseX + state.pointer.x * parallaxStrength;
                        const targetY = state.pointer.y * parallaxStrength;

                        child.position.x = THREE.MathUtils.lerp(child.position.x, targetX, 0.05);
                        child.position.y = THREE.MathUtils.lerp(child.position.y, targetY, 0.05);
                    }
                }
            });
        }

        const progress = scroll.offset;
        const activeIndex = Math.min(
            Math.floor(progress * planData.length),
            planData.length - 1
        );

        if (activeIndex !== lastIndex.current) {
            lastIndex.current = activeIndex;
            if (onIndexChange) {
                Promise.resolve().then(() => onIndexChange(activeIndex));
            }
        }

        // 3. Dynamic background gradient mixing
        const totalSegments = planData.length - 1;
        const rawSegment = progress * totalSegments;
        const segmentIndex = Math.min(Math.floor(rawSegment), totalSegments - 1);
        const segmentProgress = rawSegment - segmentIndex;

        tempCenterColor.lerpColors(
            centerColors[segmentIndex],
            centerColors[segmentIndex + 1],
            segmentProgress
        );
        tempEdgeColor.lerpColors(
            edgeColors[segmentIndex],
            edgeColors[segmentIndex + 1],
            segmentProgress
        );

        const centerHex = `#${tempCenterColor.getHexString()}`;
        const edgeHex = `#${tempEdgeColor.getHexString()}`;

        // Ensure Three.js scene background is transparent so the DOM background is visible
        if (state.scene.background !== null) {
            state.scene.background = null;
        }

        // Apply radial gradient directly to the canvas style - Optimize to avoid duplicate DOM writes
        const bgStyle = `radial-gradient(circle, ${centerHex} 0%, ${edgeHex} 100%)`;
        if (state.gl.domElement.style.background !== bgStyle) {
            state.gl.domElement.style.background = bgStyle;
        }
    })

    return (
        <>
            <ambientLight />
            <TrailLine scroll={scroll} />
            <group ref={groupRef}>
                {planData.map((data, i) => {
                    const baseX = isMobile ? (data.x > 0 ? 0.5 : -0.5) : data.x;
                    return (
                        <Image
                            key={i}
                            url={data.textureSrc}
                            position={[baseX, 0, -planGap * (i + 1)]}
                            scale={isMobile ? [2, 3] : [3.5, 5]}
                            transparent
                        />
                    );
                })}
            </group>
        </>
    )
}
