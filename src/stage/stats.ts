// Números do 3D para o contador opcional (?fps). O 3D escreve aqui uma vez por segundo
// e o contador, que fica fora do 3D, só lê.
export const stats3d = {
  active: false, // existe um palco 3D na página
  fps: 0, // quadros desenhados pelo 3D no último segundo
  frameloop: 'never' as string,
  mode: '',
  triangles: 0,
  calls: 0,
  dpr: 1,
}
