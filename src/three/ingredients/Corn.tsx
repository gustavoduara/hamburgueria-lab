import { useEffect, useMemo } from 'react'
import { Color, InstancedMesh, Matrix4, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, SphereGeometry, type Material } from 'three'
import { hashString, seededRandom } from '../../lib/random'
import { useDetail } from '../quality'

// Milho e ervilha: grãos soltos espalhados, um pouco amontoados no meio.

// Grão de milho: gordo e quadrado em cima, afinando na ponta que saiu do sabugo.
function kernelGeometry() {
  const geometry = new SphereGeometry(1, 12, 9)
  const position = geometry.getAttribute('position')
  const boxy = (value: number) => Math.sign(value) * Math.abs(value) ** 0.72
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const taper = 1 - Math.max(0, -x) * 0.45
    position.setXYZ(i, boxy(x), boxy(position.getY(i)) * taper * 0.72, boxy(position.getZ(i)) * taper * 0.86)
  }
  geometry.computeVertexNormals()
  return geometry
}

const kernel = kernelGeometry()
const pea = new SphereGeometry(1, 14, 10)
const materials = new Map<boolean, Material>()

// Em conserva: casca lisa e úmida.
function skin(physical: boolean) {
  let material = materials.get(physical)
  if (!material) {
    material = physical
      ? new MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.2 })
      : new MeshStandardMaterial({ roughness: 0.38 })
    materials.set(physical, material)
  }
  return material
}

const cornTones = ['#f3b81c', '#f7c93a', '#eaa614', '#f9d558'].map((hex) => new Color(hex))
const peaTones = ['#7a9c34', '#8bab3f', '#688a2c'].map((hex) => new Color(hex))

export function Corn({ id }: { id: string }) {
  const detail = useDetail()
  const meshes = useMemo(() => {
    const rand = seededRandom(hashString(id))
    const total = detail.mode === 'leve' ? 90 : 150
    const peas = Math.round(total * 0.36)
    const dummy = new Object3D()
    const matrices: { pea: boolean; matrix: Matrix4 }[] = []
    for (let i = 0; i < total; i++) {
      const isPea = i < peas
      // raiz quadrada espalha por igual; os últimos sobem na segunda camada, mais no meio
      const upper = i % 3 === 0
      const radius = Math.sqrt(rand()) * (upper ? 0.7 : 0.97)
      const angle = rand() * Math.PI * 2
      const size = isPea ? 0.045 + rand() * 0.008 : 0.05 + rand() * 0.01
      dummy.position.set(Math.cos(angle) * radius, (upper ? 0.082 : 0.036) + rand() * 0.012, Math.sin(angle) * radius)
      dummy.rotation.set((rand() - 0.5) * 1.2, rand() * Math.PI * 2, (rand() - 0.5) * 1.2)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      matrices.push({ pea: isPea, matrix: dummy.matrix.clone() })
    }
    return [true, false].map((peaPart) => {
      const list = matrices.filter((entry) => entry.pea === peaPart)
      const mesh = new InstancedMesh(peaPart ? pea : kernel, skin(detail.physical), list.length)
      const tones = peaPart ? peaTones : cornTones
      list.forEach((entry, k) => {
        mesh.setMatrixAt(k, entry.matrix)
        mesh.setColorAt(k, tones[Math.floor(rand() * tones.length)])
      })
      mesh.castShadow = detail.shadows
      mesh.receiveShadow = detail.shadows
      return mesh
    })
  }, [id, detail])
  // geometria e material são compartilhados; só os dados desta porção saem da memória
  useEffect(() => () => meshes.forEach((mesh) => mesh.dispose()), [meshes])
  return (
    <group>
      {meshes.map((mesh, k) => (
        <primitive key={k} object={mesh} dispose={null} />
      ))}
    </group>
  )
}
