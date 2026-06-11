'use client';
import { Experience } from "./Experience";
import styles from "./page.module.css";
import { Canvas } from "@react-three/fiber";
import { ScrollControls, useProgress } from "@react-three/drei";
import { Suspense, useState, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

interface scrollModel {
  fileName: string;
  imageSrc: string;
  link: string;
  category: string;
  author: string;
}
const scrollData: scrollModel[] = [
  {
    fileName: "ryunosuke-kikuno-ZWc9DNI81n0-unsplash.jpg",
    imageSrc: "Unsplash",
    link: "https://unsplash.com/photos/persons-hand-with-blue-paint-ZWc9DNI81n0",
    category: "blue, hand, body, and lighting",
    author: "Ryunosuke Kikuno (@ryunosuke_kikuno)"
  },
  {
    fileName: "alexander-park-VYaB7HdEUWc-unsplash.jpg",
    imageSrc: "Unsplash",
    link: "https://unsplash.com/photos/a-picture-of-a-flower-with-a-rainbow-in-the-background-VYaB7HdEUWc",
    category: "flower, digital, and glass",
    author: "Alexander Park (@peopleskynet)"
  }, {
    fileName: "divyansh-dwivedi-SnjFzCaPfkI-unsplash.jpg",
    imageSrc: "Unsplash",
    link: "https://unsplash.com/photos/close-up-of-a-glowing-lotus-flower-with-water-droplets-SnjFzCaPfkI",
    category: "dark background, spiritual, and lotus",
    author: "Divyansh Dwivedi (@iamdivyanshdwivedi)"
  }, {
    fileName: "sajad-nori-UelsuQ812FE-unsplash.jpg",
    imageSrc: "Unsplash",
    link: "https://unsplash.com/photos/blue-and-purple-rose-in-bloom-UelsuQ812FE",
    category: "rose, blossom, and blue",
    author: "Sajad Nori (@sajadnori)"
  }, {
    fileName: "mathew-mogrovejo-Kcw_VqAQIys-unsplash.jpg",
    imageSrc: "Unsplash",
    link: "https://unsplash.com/photos/a-couple-of-humming-birds-on-a-flower-Kcw_VqAQIys",
    category: "humming birds, flower, and flying",
    author: "Mathew Mogrovejo (@mathewmogrovejo18)"
  },
]

export default function Home() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayIndex, setDisplayIndex] = useState(0);
  const textInnerRef = useRef<HTMLDivElement>(null);

  const { active, progress } = useProgress();
  const [showLoader, setShowLoader] = useState(true);
  const loaderRef = useRef<HTMLDivElement>(null);

  // Slide up loading screen when loading is complete
  useGSAP(() => {
    if (!active && progress === 100) {
      gsap.to(loaderRef.current, {
        yPercent: -100,
        duration: 0.8,
        ease: "power3.inOut",
        onComplete: () => {
          setShowLoader(false);
        }
      });
    }
  }, { dependencies: [active, progress], revertOnUpdate: true });

  useGSAP(() => {
    if (activeIndex === displayIndex) return;

    // Fade out and shift up the active text container
    gsap.to(textInnerRef.current, {
      opacity: 0,
      duration: 0.01,
      ease: "none",
      onComplete: () => {
        setDisplayIndex(activeIndex);
        // Fade in and slide up the new text container
        gsap.fromTo(textInnerRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.01, ease: "none" }
        );
      }
    });
  }, { dependencies: [activeIndex], revertOnUpdate: true });

  return (
    <main className={styles.mainPage}>
      <Canvas>
        <ScrollControls pages={4} damping={0.2}>
          <Suspense fallback={null}>
            <Experience onIndexChange={setActiveIndex} />
          </Suspense>
        </ScrollControls>
        {/* <EffectComposer>
          <Noise opacity={0.03} />
        </EffectComposer> */}
      </Canvas>
      <div className={styles.navContainer}>
        <span>Playground</span>
        <span>
          Depth Scroll
        </span>
        <span>Contact</span>
      </div>
      <div className={styles.infoContainer}>

        <div className={styles.galleryTitle}>
          {/* <span>🟠 Image Gallery</span> */}
        </div>
        <div className={styles.textContent}>
          <div ref={textInnerRef} className={styles.textInner}>
            <span>
              File name: {scrollData[displayIndex].fileName}
              <br />
              Image src: Unsplash
              <br />
              Link: <a href={scrollData[displayIndex].link} target="_blank" rel="noopener noreferrer">{scrollData[displayIndex].link}</a>
            </span>

            <span>
              Category:
              <br />
              {scrollData[displayIndex].category}
            </span>

            <span>
              Author: {scrollData[displayIndex].author}
            </span>
          </div>
        </div>
      </div>
      <div className={styles.footerContainer}>
        <span>Inspired by: Houmahani Kane's <a href="https://tympanus.net/Tutorials/DepthGallery/" target="_blank">work</a></span>
      </div>
      {showLoader && (
        <div ref={loaderRef} className={styles.loaderScreen}>
          <div className={styles.loaderLogo}>
            {/* <span>PLAYGROUND</span> */}
            <span className={styles.loaderProgress}>{Math.round(progress)}%</span>
          </div>
        </div>
      )}
    </main>
  );
}
