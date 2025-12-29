/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { LANE_WIDTH } from '../../types';

// Simple Cloud particles instead of stars
const CloudField: React.FC = () => {
  const speed = useStore(state => state.speed);
  const count = 50; 
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  // Precompute positions
  const clouds = useMemo(() => {
    return new Array(count).fill(0).map(() => ({
        x: (Math.random() - 0.5) * 400,
        y: 30 + Math.random() * 40,
        z: -200 + Math.random() * 300,
        scale: 5 + Math.random() * 15,
        speedFactor: 0.5 + Math.random() * 0.5
    }));
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    const activeSpeed = speed > 0 ? speed : 2;

    clouds.forEach((cloud, i) => {
        cloud.z += activeSpeed * delta * cloud.speedFactor;
        
        if (cloud.z > 50) {
            cloud.z = -300;
            cloud.x = (Math.random() - 0.5) * 400;
        }
        
        dummy.position.set(cloud.x, cloud.y, cloud.z);
        dummy.scale.setScalar(cloud.scale);
        dummy.rotation.z = i; // random rotation variation
        dummy.updateMatrix();
        meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
    </instancedMesh>
  );
};

const LaneGuides: React.FC = () => {
    const { laneCount } = useStore();
    
    const separators = useMemo(() => {
        const lines: number[] = [];
        const startX = -(laneCount * LANE_WIDTH) / 2;
        
        for (let i = 0; i <= laneCount; i++) {
            lines.push(startX + (i * LANE_WIDTH));
        }
        return lines;
    }, [laneCount]);

    return (
        <group position={[0, 0.02, 0]}>
            {/* Road Floor */}
            <mesh position={[0, -0.02, -20]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[laneCount * LANE_WIDTH, 200]} />
                <meshBasicMaterial color="#4a5568" />
            </mesh>

            {/* Lane Lines */}
            {separators.map((x, i) => (
                <mesh key={`sep-${i}`} position={[x, 0, -20]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.08, 200]} /> 
                    <meshBasicMaterial color="#ffffff" opacity={0.8} transparent />
                </mesh>
            ))}
        </group>
    );
};

const DaySun: React.FC = () => {
    return (
        <group position={[30, 80, -100]}>
            <mesh>
                <sphereGeometry args={[15, 32, 32]} />
                <meshBasicMaterial color="#FFFFE0" /> 
            </mesh>
            {/* Halo */}
            <mesh scale={[1.5, 1.5, 1.5]}>
                 <sphereGeometry args={[12, 32, 32]} />
                 <meshBasicMaterial color="#FFD700" transparent opacity={0.3} />
            </mesh>
        </group>
    );
};

const MovingEnvironment: React.FC = () => {
    const speed = useStore(state => state.speed);
    const meshRef = useRef<THREE.Mesh>(null);
    const offsetRef = useRef(0);
    
    useFrame((state, delta) => {
        if (meshRef.current) {
             const activeSpeed = speed > 0 ? speed : 5;
             offsetRef.current += activeSpeed * delta;
             
             const cellSize = 20;
             const zPos = -100 + (offsetRef.current % cellSize);
             meshRef.current.position.z = zPos;
        }
    });

    return (
        // Grass/Terrain visual
        <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.0, -100]}>
            <planeGeometry args={[500, 500]} />
            <meshBasicMaterial color="#38a169" /> 
        </mesh>
    );
};

export const Environment: React.FC = () => {
  return (
    <>
      <color attach="background" args={['#87CEEB']} />
      <fog attach="fog" args={['#87CEEB', 30, 150]} />
      
      <ambientLight intensity={1.2} color="#ffffff" />
      <directionalLight position={[50, 100, 50]} intensity={2.0} color="#ffffee" castShadow />
      
      <CloudField />
      <MovingEnvironment />
      <LaneGuides />
      <DaySun />
    </>
  );
};