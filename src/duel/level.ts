const doors = [388,700].map(x=>({x,y:330,w:30,h:156}))

export const arena = {
  bounds: { x:80, y:222, w:992, h:352 },
  walls: doors.flatMap(({x,w})=>[{x,y:222,w,h:108},{x,y:486,w,h:88}]),
  doors,
  spawn: {x:148,y:408},
  pads: [{x:328,y:354},{x:640,y:462}],
  site: {x:1000,y:408},
  spots: [235,535,847].map(x=>[354,408,462].map(y=>({x,y}))),
  trapRadius: 44
}
