/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text3D, Center } from '@react-three/drei';
import { v4 as uuidv4 } from 'uuid';
import { useStore, TARGET_WORD } from '../../store';
import { GameObject, ObjectType, LANE_WIDTH, SPAWN_DISTANCE, REMOVE_DISTANCE, GameStatus, GEMINI_COLORS } from '../../types';
import { audio } from '../System/Audio';

// Geometry Constants
const OBSTACLE_HEIGHT = 1.6;
const OBSTACLE_GEOMETRY = new THREE.ConeGeometry(0.9, OBSTACLE_HEIGHT, 6);
const OBSTACLE_RING_GEO = new THREE.RingGeometry(0.6, 0.9, 6);

// Coin Geometry (Slightly larger and thicker to look like a gold coin)
const COIN_GEOMETRY = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 32);

// Heart Geometry (Shape Extrusion)
const HEART_SHAPE = new THREE.Shape();
HEART_SHAPE.moveTo(0.25, 0.25);
HEART_SHAPE.bezierCurveTo(0.25, 0.25, 0.20, 0, 0, 0);
HEART_SHAPE.bezierCurveTo(-0.30, 0, -0.30, 0.35, -0.30, 0.35);
HEART_SHAPE.bezierCurveTo(-0.30, 0.55, -0.10, 0.77, 0.25, 0.95);
HEART_SHAPE.bezierCurveTo(0.60, 0.77, 0.80, 0.55, 0.80, 0.35);
HEART_SHAPE.bezierCurveTo(0.80, 0.35, 0.80, 0, 0.50, 0);
HEART_SHAPE.bezierCurveTo(0.35, 0, 0.25, 0.25, 0.25, 0.25);
const HEART_GEOMETRY = new THREE.ExtrudeGeometry(HEART_SHAPE, { depth: 0.2, bevelEnabled: true, bevelSegments: 2, steps: 2, bevelSize: 0.05, bevelThickness: 0.05 });
HEART_GEOMETRY.center();

// Shadow Geometries
const SHADOW_LETTER_GEO = new THREE.PlaneGeometry(2, 0.6);
const SHADOW_COIN_GEO = new THREE.CircleGeometry(0.5, 16);
const SHADOW_DEFAULT_GEO = new THREE.CircleGeometry(0.8, 6);

const PARTICLE_COUNT = 600;
const BASE_LETTER_INTERVAL = 120; 

// Font for 3D Text
const FONT_URL = "https://cdn.jsdelivr.net/npm/three/examples/fonts/helvetiker_bold.typeface.json";

// --- Particle System ---
const ParticleSystem: React.FC = () => {
    const mesh = useRef<THREE.InstancedMesh>(null);
    const dummy = useMemo(() => new THREE.Object3D(), []);
    
    const particles = useMemo(() => new Array(PARTICLE_COUNT).fill(0).map(() => ({
        life: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        color: new THREE.Color()
    })), []);

    useEffect(() => {
        const handleExplosion = (e: CustomEvent) => {
            const { position, color } = e.detail;
            let spawned = 0;
            const burstAmount = 40; 

            for(let i = 0; i < PARTICLE_COUNT; i++) {
                const p = particles[i];
                if (p.life <= 0) {
                    p.life = 1.0 + Math.random() * 0.5; 
                    p.pos.set(position[0], position[1], position[2]);
                    
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const speed = 2 + Math.random() * 10;
                    
                    p.vel.set(
                        Math.sin(phi) * Math.cos(theta),
                        Math.sin(phi) * Math.sin(theta),
                        Math.cos(phi)
                    ).multiplyScalar(speed);

                    p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
                    p.rotVel.set(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).multiplyScalar(5);
                    
                    p.color.set(color);
                    
                    spawned++;
                    if (spawned >= burstAmount) break;
                }
            }
        };
        
        window.addEventListener('particle-burst', handleExplosion as any);
        return () => window.removeEventListener('particle-burst', handleExplosion as any);
    }, [particles]);

    useFrame((state, delta) => {
        if (!mesh.current) return;
        const safeDelta = Math.min(delta, 0.1);

        particles.forEach((p, i) => {
            if (p.life > 0) {
                p.life -= safeDelta * 1.5;
                p.pos.addScaledVector(p.vel, safeDelta);
                p.vel.y -= safeDelta * 5; 
                p.vel.multiplyScalar(0.98);

                p.rot.x += p.rotVel.x * safeDelta;
                p.rot.y += p.rotVel.y * safeDelta;
                
                dummy.position.copy(p.pos);
                const scale = Math.max(0, p.life * 0.25);
                dummy.scale.set(scale, scale, scale);
                
                dummy.rotation.set(p.rot.x, p.rot.y, p.rot.z);
                dummy.updateMatrix();
                
                mesh.current!.setMatrixAt(i, dummy.matrix);
                mesh.current!.setColorAt(i, p.color);
            } else {
                dummy.scale.set(0,0,0);
                dummy.updateMatrix();
                mesh.current!.setMatrixAt(i, dummy.matrix);
            }
        });
        
        mesh.current.instanceMatrix.needsUpdate = true;
        if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    });

    return (
        <instancedMesh ref={mesh} args={[undefined, undefined, PARTICLE_COUNT]}>
            <octahedronGeometry args={[0.5, 0]} />
            <meshBasicMaterial toneMapped={false} transparent opacity={0.9} />
        </instancedMesh>
    );
};


const getRandomLane = (laneCount: number) => {
    const max = Math.floor(laneCount / 2);
    return Math.floor(Math.random() * (max * 2 + 1)) - max;
};

export const LevelManager: React.FC = () => {
  const { 
    status, 
    speed, 
    collectCoin, 
    collectLetter, 
    collectedLetters,
    laneCount,
    setDistance,
    takeDamage,
    heal
  } = useStore();
  
  const objectsRef = useRef<GameObject[]>([]);
  const [renderTrigger, setRenderTrigger] = useState(0);
  const prevStatus = useRef(status);

  const playerObjRef = useRef<THREE.Object3D | null>(null);
  const distanceTraveled = useRef(0);
  const nextLetterDistance = useRef(BASE_LETTER_INTERVAL);

  useEffect(() => {
    const isRestart = status === GameStatus.PLAYING && prevStatus.current === GameStatus.GAME_OVER;
    const isMenuReset = status === GameStatus.MENU;
    const isVictoryReset = status === GameStatus.PLAYING && prevStatus.current === GameStatus.VICTORY;

    if (isMenuReset || isRestart || isVictoryReset) {
        objectsRef.current = [];
        setRenderTrigger(t => t + 1);
        
        distanceTraveled.current = 0;
        nextLetterDistance.current = BASE_LETTER_INTERVAL;

    } else if (status === GameStatus.GAME_OVER || status === GameStatus.VICTORY) {
        setDistance(Math.floor(distanceTraveled.current));
    }
    
    prevStatus.current = status;
  }, [status, setDistance]);

  useFrame((state) => {
      if (!playerObjRef.current) {
          const group = state.scene.getObjectByName('PlayerGroup');
          if (group && group.children.length > 0) {
              playerObjRef.current = group.children[0];
          }
      }
  });

  useFrame((state, delta) => {
    if (status !== GameStatus.PLAYING) return;

    const safeDelta = Math.min(delta, 0.05); 
    const dist = speed * safeDelta;
    
    distanceTraveled.current += dist;
    // Update store periodically
    if (Math.floor(distanceTraveled.current) % 20 === 0) {
        setDistance(Math.floor(distanceTraveled.current));
    }

    let hasChanges = false;
    let playerPos = new THREE.Vector3(0, 0, 0);
    
    if (playerObjRef.current) {
        playerObjRef.current.getWorldPosition(playerPos);
    }

    const currentObjects = objectsRef.current;
    const keptObjects: GameObject[] = [];
    const newSpawns: GameObject[] = [];

    for (const obj of currentObjects) {
        let moveAmount = dist;
        const prevZ = obj.position[2];
        obj.position[2] += moveAmount;
        
        let keep = true;
        if (obj.active) {
            const zThreshold = 2.0; 
            const inZZone = (prevZ < playerPos.z + zThreshold) && (obj.position[2] > playerPos.z - zThreshold);
            
            if (inZZone) {
                const dx = Math.abs(obj.position[0] - playerPos.x);
                if (dx < 0.9) { 
                     const isDamageSource = obj.type === ObjectType.OBSTACLE;
                     
                     if (isDamageSource) {
                         const playerBottom = playerPos.y;
                         const playerTop = playerPos.y + 1.8; 

                         let objBottom = obj.position[1] - 0.5;
                         let objTop = obj.position[1] + 0.5;

                         if (obj.type === ObjectType.OBSTACLE) {
                             objBottom = 0;
                             objTop = OBSTACLE_HEIGHT;
                         }

                         const isHit = (playerBottom < objTop) && (playerTop > objBottom);

                         if (isHit) { 
                             takeDamage(); // Lose a life
                             audio.playDamage();
                             obj.active = false; 
                             hasChanges = true;
                         }
                     } else {
                         // Collectible Collision
                         const dy = Math.abs(obj.position[1] - playerPos.y);
                         if (dy < 2.5) { 
                            if (obj.type === ObjectType.COIN) {
                                collectCoin(obj.points || 50);
                                audio.playGemCollect();
                            }
                            if (obj.type === ObjectType.LETTER && obj.targetIndex !== undefined) {
                                collectLetter(obj.targetIndex);
                                audio.playLetterCollect();
                            }
                            if (obj.type === ObjectType.HEART) {
                                heal();
                                audio.playGemCollect(); // Use same sound for now or add new one
                            }
                            
                            window.dispatchEvent(new CustomEvent('particle-burst', { 
                                detail: { 
                                    position: obj.position, 
                                    color: obj.color || '#ffffff' 
                                } 
                            }));

                            obj.active = false;
                            hasChanges = true;
                         }
                     }
                }
            }
        }

        if (obj.position[2] > REMOVE_DISTANCE) {
            keep = false;
            hasChanges = true;
        }

        if (keep) {
            keptObjects.push(obj);
        }
    }

    if (newSpawns.length > 0) {
        keptObjects.push(...newSpawns);
    }

    // --- Spawning Logic ---
    let furthestZ = 0;
    
    if (keptObjects.length > 0) {
        furthestZ = Math.min(...keptObjects.map(o => o.position[2]));
    } else {
        furthestZ = -20;
    }

    if (furthestZ > -SPAWN_DISTANCE) {
         // Decrease gap as speed increases to make it harder
         const minGap = Math.max(8, 14 - (speed * 0.15)); 
         const spawnZ = Math.min(furthestZ - minGap, -SPAWN_DISTANCE);
         
         const isLetterDue = distanceTraveled.current >= nextLetterDistance.current;

         if (isLetterDue) {
             const lane = getRandomLane(laneCount);
             const availableIndices = TARGET_WORD.map((_, i) => i).filter(i => !collectedLetters.includes(i));

             if (availableIndices.length > 0) {
                 const chosenIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
                 const val = TARGET_WORD[chosenIndex];
                 const color = GEMINI_COLORS[chosenIndex];

                 keptObjects.push({
                    id: uuidv4(),
                    type: ObjectType.LETTER,
                    position: [lane * LANE_WIDTH, 1.0, spawnZ], 
                    active: true,
                    color: color,
                    value: val,
                    targetIndex: chosenIndex
                 });
                 
                 nextLetterDistance.current += BASE_LETTER_INTERVAL;
                 hasChanges = true;
             } else {
                keptObjects.push({
                    id: uuidv4(),
                    type: ObjectType.COIN,
                    position: [lane * LANE_WIDTH, 1.2, spawnZ],
                    active: true,
                    color: '#ffd700',
                    points: 50
                });
                hasChanges = true;
             }

         } else {
            // PROGRESSIVE DIFFICULTY
            // Calculate a difficulty factor from 0 to 1 based on distance (0 to 4000m)
            const difficulty = Math.min(1.0, distanceTraveled.current / 4000);
            
            // Obstacle chance starts at 15% and goes up to 60%
            let baseObstacleChance = 0.15 + (0.45 * difficulty);
            
            // DIFFICULTY MODIFIER: INCREASE OBSTACLE QUANTITY AT THE END
            const lettersRemaining = TARGET_WORD.length - collectedLetters.length;
            if (lettersRemaining === 2) {
                baseObstacleChance *= 1.2; // Increase by 20%
            } else if (lettersRemaining <= 1) {
                baseObstacleChance *= 1.3; // Increase by 30%
            }
            
            // Random chance check
            if (Math.random() < baseObstacleChance) {
                 const availableLanes = [];
                 const maxLane = Math.floor(laneCount / 2);
                 for (let i = -maxLane; i <= maxLane; i++) availableLanes.push(i);
                 availableLanes.sort(() => Math.random() - 0.5);
                 
                 // Density of walls increases with difficulty
                 const maxWalls = Math.max(1, laneCount - 2);
                 let countToSpawn = 1;
                 
                 // Higher chance of multiple walls as difficulty increases
                 if (difficulty > 0.3 && Math.random() > 0.7) countToSpawn = Math.min(2, maxWalls);
                 if (difficulty > 0.7 && Math.random() > 0.8) countToSpawn = maxWalls;

                 for (let i = 0; i < countToSpawn; i++) {
                     const lane = availableLanes[i];
                     keptObjects.push({
                         id: uuidv4(),
                         type: ObjectType.OBSTACLE,
                         position: [lane * LANE_WIDTH, OBSTACLE_HEIGHT / 2, spawnZ],
                         active: true,
                         color: '#ff0054'
                     });

                     // Coin above obstacle
                     if (Math.random() < 0.3) {
                         keptObjects.push({
                             id: uuidv4(),
                             type: ObjectType.COIN,
                             position: [lane * LANE_WIDTH, OBSTACLE_HEIGHT + 1.2, spawnZ],
                             active: true,
                             color: '#ffd700',
                             points: 100
                         });
                     }
                 }
                 hasChanges = true;
            } else {
                // Spawn coins or hearts if no obstacle
                if (Math.random() < 0.3) {
                     // Heart Chance (Rare: 1%)
                    if (Math.random() < 0.01) {
                        const lane = getRandomLane(laneCount);
                        keptObjects.push({
                            id: uuidv4(),
                            type: ObjectType.HEART,
                            position: [lane * LANE_WIDTH, 1.2, spawnZ],
                            active: true,
                            color: '#ff1493'
                        });
                    } else {
                        const lane = getRandomLane(laneCount);
                        keptObjects.push({
                            id: uuidv4(),
                            type: ObjectType.COIN,
                            position: [lane * LANE_WIDTH, 1.2, spawnZ],
                            active: true,
                            color: '#ffd700',
                            points: 50
                        });
                    }
                    hasChanges = true;
                }
            }
         }
    }

    if (hasChanges) {
        objectsRef.current = keptObjects;
        setRenderTrigger(t => t + 1);
    }
  });

  return (
    <group>
      <ParticleSystem />
      {objectsRef.current.map(obj => {
        if (!obj.active) return null;
        return <GameEntity key={obj.id} data={obj} />;
      })}
    </group>
  );
};

const GameEntity: React.FC<{ data: GameObject }> = React.memo(({ data }) => {
    const groupRef = useRef<THREE.Group>(null);
    const visualRef = useRef<THREE.Group>(null);
    const shadowRef = useRef<THREE.Mesh>(null);
    
    useFrame((state, delta) => {
        if (groupRef.current) {
            groupRef.current.position.set(data.position[0], 0, data.position[2]);
        }

        if (visualRef.current) {
            const baseHeight = data.position[1];
            
            if (data.type === ObjectType.COIN) {
                // Spin coin on Y axis
                visualRef.current.rotation.y += delta * 4;
                visualRef.current.position.y = baseHeight + Math.sin(state.clock.elapsedTime * 4) * 0.1;
                // Face the camera flatly initially (Geometry is cylinder lying down, so rotate x to 90deg makes it a wheel, 
                // but we want a face-on coin. Cylinder default is vertical. 
                // Rotate X 90 degrees makes it rollable. 
                // We want it upright facing Z. 
                visualRef.current.rotation.x = Math.PI / 2; 
                visualRef.current.rotation.z = Math.PI / 2; // Adjust orientation to face player
            } else if (data.type === ObjectType.HEART) {
                visualRef.current.rotation.y += delta * 2;
                visualRef.current.position.y = baseHeight + Math.sin(state.clock.elapsedTime * 3) * 0.15;
                visualRef.current.rotation.x = 0; 
            } else if (data.type !== ObjectType.OBSTACLE) {
                visualRef.current.rotation.y += delta * 3;
                const bobOffset = Math.sin(state.clock.elapsedTime * 4 + data.position[0]) * 0.1;
                visualRef.current.position.y = baseHeight + bobOffset;
                if (shadowRef.current) {
                    shadowRef.current.scale.setScalar(1 - bobOffset);
                }
            } else {
                visualRef.current.position.y = baseHeight;
            }
        }
    });

    const shadowGeo = useMemo(() => {
        if (data.type === ObjectType.LETTER) return SHADOW_LETTER_GEO;
        if (data.type === ObjectType.COIN) return SHADOW_COIN_GEO;
        if (data.type === ObjectType.HEART) return SHADOW_COIN_GEO;
        return SHADOW_DEFAULT_GEO; 
    }, [data.type]);

    return (
        <group ref={groupRef} position={[data.position[0], 0, data.position[2]]}>
            {shadowGeo && (
                <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} geometry={shadowGeo}>
                    <meshBasicMaterial color="#000000" opacity={0.3} transparent />
                </mesh>
            )}

            <group ref={visualRef} position={[0, data.position[1], 0]}>
                
                {data.type === ObjectType.OBSTACLE && (
                    <group>
                        <mesh geometry={OBSTACLE_GEOMETRY} castShadow receiveShadow>
                             <meshStandardMaterial color="#FF3333" roughness={0.5} metalness={0.1} />
                        </mesh>
                         <mesh position={[0, -OBSTACLE_HEIGHT/2 + 0.05, 0]} rotation={[-Math.PI/2,0,0]} geometry={OBSTACLE_RING_GEO}>
                             <meshBasicMaterial color="#000000" transparent opacity={0.2} side={THREE.DoubleSide} />
                         </mesh>
                    </group>
                )}

                {data.type === ObjectType.HEART && (
                    <mesh geometry={HEART_GEOMETRY} rotation={[Math.PI, 0, 0]} scale={[0.8, 0.8, 0.8]}>
                        <meshStandardMaterial color="#ff0044" emissive="#ff0000" emissiveIntensity={0.5} metalness={0.5} roughness={0.2} />
                    </mesh>
                )}

                {data.type === ObjectType.COIN && (
                    <group>
                        {/* Outer Edge */}
                        <mesh geometry={COIN_GEOMETRY}>
                             <meshStandardMaterial 
                                color="#FFD700" 
                                metalness={1.0} 
                                roughness={0.1} 
                                emissive="#B8860B" 
                                emissiveIntensity={0.3} 
                            />
                        </mesh>
                        {/* Inner detail (simulate embossed look) */}
                        <mesh position={[0, 0.06, 0]} rotation={[0,0,0]}>
                            <cylinderGeometry args={[0.35, 0.35, 0.02, 32]} />
                            <meshStandardMaterial color="#FFC700" metalness={0.8} roughness={0.2} />
                        </mesh>
                        <mesh position={[0, -0.06, 0]} rotation={[0,0,0]}>
                            <cylinderGeometry args={[0.35, 0.35, 0.02, 32]} />
                            <meshStandardMaterial color="#FFC700" metalness={0.8} roughness={0.2} />
                        </mesh>
                    </group>
                )}

                {data.type === ObjectType.LETTER && data.value && (
                    <Center>
                        <Text3D font={FONT_URL} size={0.8} height={0.2} curveSegments={12}>
                            {data.value}
                            <meshStandardMaterial color={data.color} emissive={data.color} emissiveIntensity={0.4} />
                        </Text3D>
                    </Center>
                )}
            </group>
        </group>
    );
});