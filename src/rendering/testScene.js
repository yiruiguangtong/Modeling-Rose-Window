import * as THREE from 'three'
import { sceneColors } from './colors.js'
import { Line2 } from 'three/addons/lines/Line2.js'
import { LineGeometry } from 'three/addons/lines/LineGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'

function makeCircle() {
  // A built-in display curve for testing the viewer.
  const path = new THREE.EllipseCurve(0, 0, 1.6, 1.6)
  const positions = path.getPoints(128).flatMap(point => [point.x, point.y, 0])
  const circle = new Line2(
    new LineGeometry().setPositions(positions),
    new LineMaterial({ color: sceneColors.outline, linewidth: 3 }),
  )
  circle.position.set(-2.2, 1.6, 0)
  return circle
}

function makeCube() {
  const geometry = new THREE.BoxGeometry(2.6, 2.6, 2.6)
  const cube = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: 0x9698b0, roughness: 0.8,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }))
  cube.position.set(2.1, 1.3, 0)
  cube.castShadow = true
  cube.add(new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0x575870, transparent: true, opacity: 0.65 }),
  ))
  return cube
}

function addLights(scene) {
  const sun = new THREE.DirectionalLight(0xfff9ef, 2)
  sun.position.set(-5, 8, 6)
  sun.castShadow = true
  // Cover the largest supported frame, including its recessed members.
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 22 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 4
  sun.shadow.intensity = 0.65
  sun.shadow.normalBias = 0.006
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.ShadowMaterial({ opacity: 0.16, depthWrite: false }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  const fill = new THREE.HemisphereLight(0xfffdf9, 0xc3bdb5, 1.32)
  scene.add(sun, fill, ground)

  // A neutral key and soft fill keep the shared limestone material readable in recesses.
  function setStoneLighting(enabled) {
    sun.color.setHex(enabled ? 0xffffff : 0xfff9ef)
    sun.position.set(-5, enabled ? 7 : 8, enabled ? 11 : 6)
    sun.intensity = enabled ? 2.35 : 2
    fill.color.setHex(enabled ? 0xffffff : 0xfffdf9)
    fill.groundColor.setHex(enabled ? 0xffffff : 0xc3bdb5)
    fill.intensity = enabled ? 1.25 : 1.32
  }
  return { ground, setStoneLighting }
}

export function createTestScene() {
  const scene = new THREE.Scene()
  const lighting = addLights(scene)
  const circle = makeCircle()
  const cube = makeCube()
  scene.add(circle, cube)
  return { scene, objects: { circle, cube }, ...lighting }
}
