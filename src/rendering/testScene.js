import * as THREE from 'three'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

function makeCircle() {
  // A built-in display curve for testing the viewer.
  const path = new THREE.EllipseCurve(0, 0, 1.6, 1.6)
  const positions = path.getPoints(128).flatMap(point => [point.x, point.y, 0])
  const circle = new Line2(
    new LineGeometry().setPositions(positions),
    new LineMaterial({ color: 0x62e5d0, linewidth: 3 }),
  )
  circle.position.set(-2.2, 1.6, 0)
  return circle
}

function makeCube() {
  const geometry = new THREE.BoxGeometry(2.6, 2.6, 2.6)
  const cube = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: 0x9294f6, roughness: 0.8,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }))
  cube.position.set(2.1, 1.3, 0)
  cube.castShadow = true
  cube.add(new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0xd4d6ff, transparent: true, opacity: 0.65 }),
  ))
  return cube
}

function addLights(scene) {
  const sun = new THREE.DirectionalLight(0xfffaff, 2.2)
  sun.position.set(-4, 9, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.radius = 5
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ opacity: 0.36, depthWrite: false }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(sun, new THREE.HemisphereLight(0xf4f7ff, 0xa2a7ea, 1.5), ground)
  return ground
}

export function createTestScene() {
  const scene = new THREE.Scene()
  const ground = addLights(scene)
  const circle = makeCircle()
  const cube = makeCube()
  scene.add(circle, cube)
  return { scene, objects: { circle, cube }, ground }
}
