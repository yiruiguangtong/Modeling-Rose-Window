import { describe, expect, it } from 'vitest'
import { Box3, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'
import { frameCamera } from '../src/rendering/cameras.js'
import { createTestScene } from '../src/rendering/testScene.js'

describe('Stage 0', () => {
  const { objects } = createTestScene()

  it('places the circle and cube on opposite sides of the origin on the ground', () => {
    const circle = new Box3().setFromObject(objects.circle)
    const cube = new Box3().setFromObject(objects.cube)
    expect(circle.max.x).toBeLessThan(0)
    expect(cube.min.x).toBeGreaterThan(0)
    expect(circle.min.y).toBeCloseTo(0)
    expect(cube.min.y).toBeCloseTo(0)
    expect(objects.cube.geometry.index.count / 3).toBe(12)
  })

  for (const [width, height, reserved] of [[1366, 728, 286], [390, 540, 0], [844, 390, 286]]) {
    for (const Camera of [PerspectiveCamera, OrthographicCamera]) {
      it(`frames both objects in ${width} × ${height} with ${Camera.name}`, () => {
        const camera = new Camera(34, 1, 0.1, 500)
        frameCamera(camera, width, height, reserved)
        camera.updateMatrixWorld()
        for (const object of Object.values(objects)) {
          const bounds = new Box3().setFromObject(object)
          for (const x of [bounds.min.x, bounds.max.x]) {
            for (const y of [bounds.min.y, bounds.max.y]) {
              for (const z of [bounds.min.z, bounds.max.z]) {
                const p = new Vector3(x, y, z).project(camera)
                expect(p.x).toBeGreaterThan(-1)
                expect(p.x).toBeLessThan(1 - 2 * reserved / width)
                expect(Math.abs(p.y)).toBeLessThan(1)
                expect(Math.abs(p.z)).toBeLessThan(1)
              }
            }
          }
        }
      })
    }
  }

  it('restores a parallel, undistorted front view after a zoom and pan', () => {
    const camera = new OrthographicCamera()
    camera.zoom = 3
    camera.position.set(1, 2, 4)
    frameCamera(camera, 1200, 800, 286)
    camera.updateMatrixWorld()
    expect(camera.zoom).toBe(1)
    const point = new Vector3(1, 1, 0).project(camera)
    const behind = new Vector3(1, 1, -3).project(camera)
    expect(point.x).toBeCloseTo(behind.x)
    expect(point.y).toBeCloseTo(behind.y)
    const origin = new Vector3().project(camera)
    expect((point.x - origin.x) * 1200).toBeCloseTo((point.y - origin.y) * 800)
  })
})
