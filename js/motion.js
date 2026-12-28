// 由演示视频的原始轨迹同步生成。
(function(){
// Each line specifies a set, a duration in seconds and a representative frame fraction.
// p = planet, g = gate, r = road, n = neon, s = sky, h = hall.
const sets={a:'hero',c:'time',d:'dolls',p:'planet',g:'gate',r:'road',n:'neon',s:'sky',h:'hall'}
const specs=`
p06.71 g16.59 n06.48 r08.155 s06.45 g05.44 r36.53 p06.96 s16.45 n16.35
h06.48 r05.78 n15.58 s06.42 p14.60 h17.66 g06.22 g16.83 g06.56 n06.50
p15.62 n14.85 g14.79 s16.53 r25.48 p06.27 s09.28 h05.54 r36.50 g15.55
h15.79 p16.29 n05.36 r15.70 g07.59 s16.35 n15.58 h06.67 s17.41 r06.47
p16.73 g15.73 n07.72 g06.71 s07.60 p06.44 g17.35 r18.26 h16.53 s06.42
n17.24 r28.47 p16.40 g06.30 r06.55 r36.60 r16.67 r05.49 r37.65
s07.60 r25.42 s18.31 r16.35 h06.52 h16.57 n04.40 p14.67 g07.46 s16.41 r06.43
h06.51 p05.42 n17.55 g08.35 s18.35 p07.40 r37.47 g16.33 s08.61 g07.38
s17.51 p06.36 n15.64 h06.62 g16.33 s06.16 n06.31 h16.30 r15.27 r26.40
g07.51 n17.49 s17.58 p18.46 h07.66 g16.63 h16.25 n07.64 r36.58 p06.67
c08.48 a07.39 p16.43 a16.65 h07.52 d08.50 a16.63 a07.27 h06.16 a15.69
d16.71 d19.42 g15.34 s06.73 h16.36 a08.57 g06.51 d26.38 r16.46 g16.62
n07.72 r09.40 g09.28 n06.34 d17.57 h17.25 g16.41 n16.41 r05.48 g06.73
g17.86 r16.46 g06.61 h06.34 n15.58 r06.16 c16.50 c07.62 r24.51 g08.28
a07.69 c36.56 h06.39 r06.37 n15.79 a16.57 g07.25 r36.60 r18.41 d26.38
`.trim().split(/\s+/)
const shots=specs.map((s,k)=>({id:k+1,set:sets[s[0]],variant:+s[1],seconds:+s[2],cover:+s.slice(3)}))
const PI=Math.PI,D=PI/180,{sin,cos,tan,atan}=Math
const clamp=t=>Math.max(0,Math.min(t,1)),smooth=(t)=>{let f=clamp(t);return f*f*(3-2*f)}
function sample(id,t) {
 const shot=shots[id-1],time=t*shot.seconds
 const s=smooth(t),u=.26*t+.74*s,w=sin(PI*t),yoyo=w*w
 const mix=(a,b,v=u)=>a+(b-a)*v
 // Reference units. +Y is up. +X points right when looking along -Z.
 const shotAt=(cx,cy,cz,tx=0,ty=1,tz=0,fov=34,roll=0,x=0,z=0,heading=0)=>
   ({id,cam:[cx,cy,cz],aim:[tx,ty,tz],fov,roll,x,z,heading,t,time})
 const orbit=(a,d,h=1.2,y=1,f=34,b=0,x=0,z=0)=>shotAt(x+sin(a*D)*d,h,z+cos(a*D)*d,x,y,z,f,b,x,z)
 const pan=(a,h,d,y=1,tilt=0,f=34,roll=0)=>shotAt(0,h,d,d*sin(a*D),y+tilt,d-d*cos(a*D),f,roll)
 const tilt=(a,h,d,f=34)=>shotAt(0,h,d,0,h+tan(a*D)*d,0,f)
 const travel=(x,dx,h,z,y=.78,look=0,f=34,roll=0)=>shotAt(x+dx,h,z,x+look,y,0,f,roll,x)
 const vert=(d,ratio=.058)=>2*atan(ratio/d)/D
 const zoom=(a,b,v=u)=>2*atan(1/mix(1/tan(a*D/2),1/tan(b*D/2),v))/D
 const j=(seed,hz=1)=>.52*sin(time*hz*2.8+seed)+.30*cos(time*hz*4.4-3*seed)+.18*sin(time*hz*9.47+seed*5)
 switch(id){
 case 1:return shotAt(0,1.32,mix(8,2.22),0,1.32)
 case 2:return shotAt(0,1.12,mix(2.85,11.8),0,1.12)
 case 3:{const x=mix(-2.8,2.8);return shotAt(x,1.18,7.4,x,1.18)}
 case 4:return orbit(-24+360*t,6.6,1.25,.78,36)
 case 5:return pan(mix(-44,44),1.16,6.9,1.16,0,37)
 case 6:return shotAt(0,mix(.17,2.42),8.1,0,mix(.17,2.42))
 case 7:return travel(mix(-10,10,t),1.15,1.02,6.9,.78,.50,34)
 case 8:return shotAt(0,1.32,8,0,1.32,0,2*atan(tan(17*D)*mix(8,2.22)/8)/D)
 case 9:return shotAt(0,mix(1.22,9.2),mix(4.55,15),0,1.1)
 case 10:{const d=mix(10,3.1);return shotAt(0,1.12,d,0,1.12,0,vert(d,1.87))}
 case 11:return shotAt(0,.23,mix(12,3.1),0,.23+mix(12,3.1)*.127,0,40)
 case 12:return orbit(41,mix(3.8,9),.41,.75,39)
 case 13:return shotAt(0,mix(5.53,2.36),mix(10,2.9),0,1.06)
 case 14:return shotAt(0,mix(3.2,9),mix(3.3,10.3),0,1.05)
 case 15:return shotAt(-.35,1.56,mix(8.2,1.75,smooth((t-.24)/.29)),0,1.58)
 case 16:return shotAt(0,1.15,2.1+3.55*smooth(t/.37)+6*smooth((t-.52)/.48),0,1.15)
 case 17:return shotAt(0,.93,mix(9,-3.4),0,.93,-13,47)
 case 18:return shotAt(0,1.02,mix(-3.1,9.4),0,1.02,-11,44)
 case 19:return pan(mix(52,-36),1.48,7.1,1.15)
 case 20:return tilt(mix(-17,33),.88,6.8,39)
 case 21:return tilt(mix(27,-21),1.43,5.3,37)
 case 22:return pan(mix(-95,3,smooth((t-.33)/.23)),1.03,6.95,1.19,0,40)
 case 23:return tilt(mix(33,-1,smooth((t-.32)/.21)),1.2,7.1,37)
 case 24:return pan(mix(-34,34),1.9,8,1.9,mix(-2.95,2.95),41)
 case 25:return travel(mix(-9,9,t),-mix(-9,9,t),1.2,5.8)
 case 26:return pan(-5+37*yoyo,1.36,5.3,1.09)
 case 27:return pan(360*t,.75,7.2,1.28,0,50)
 case 28:{let x=mix(2.3,-2.3);return shotAt(x,1.05,6.82,x,1.05)}
 case 29:{let x=mix(-3.1,3.1);return shotAt(x,7.7,.001,x,.8,0,40)}
 case 30:{let x=mix(-2.65,2.65);return shotAt(x,.86,7.42,x,.97,0,36)}
 case 31:{let x=mix(5.16,0);return shotAt(x,1.28,5.43,0,1)}
 case 32:return shotAt(mix(-3.3,3.3),1.1,4.45,0,1.05)
 case 33:return shotAt(mix(-3.8,1.4),1.06,mix(9.1,4.75),0,1.07)
 case 34:return shotAt(mix(1,7),1.13,mix(4.6,7.7),0,.76,0,39)
 case 35:return shotAt(2.27*sin(t*PI*2),1.42,mix(10.6,4.7),0,1.11,0,38)
 case 36:{let x=mix(-2.53,2.53,yoyo);return shotAt(x,.6,6.8,x,.97)}
 case 37:return shotAt(0,mix(2.62,.28),8.6,0,mix(2.62,.28))
 case 38:return shotAt(0,mix(.2,3.99),4.9,0,1)
 case 39:return shotAt(0,mix(6.3,-1.92),5.58,0,1.17)
 case 40:return shotAt(mix(4,-2.7),mix(.44,5.3),6.15,0,.77)
 case 41:return shotAt(mix(-3,.5),mix(6,.4),4.18,0,1.09)
 case 42:return shotAt(0,mix(.32,3.77),7.56,0,mix(.32,4.58,s),0,41)
 case 43:return shotAt(0,mix(1.06,9.78),mix(6.8,.01),0,1.08,0,39)
 case 44:return shotAt(0,mix(6.7,1.02),8.1,0,1.06,0,36)
 case 45:return shotAt(0,-1.42+5.4*yoyo,6.21,0,1.1)
 case 46:return orbit(mix(-78,12),4.72,1.33,1.08)
 case 47:return orbit(mix(-83,97),7,1.51,1.01,39)
 case 48:return orbit(mix(18,288),6.35,1.18,.8,37)
 case 49:return orbit(mix(-75,101),1.82,1.09,1,52)
 case 50:return orbit(mix(-65,65),5.26,-.61,1.04,36)
 case 51:return orbit(mix(-104,78),4.14,6.17,1.01,35)
 case 52:return shotAt(7.5*sin(PI*2*t),1.1,4.9*cos(PI*2*t),0,.72,0,39)
 case 53:return orbit(mix(4,-117,yoyo),4.82,1.33,1.17)
 case 54:return orbit(mix(15,-15),7.01,1.07,1.11,30)
 case 55:return travel(mix(-26,26,t),-6.12,1.82,.51)
 case 56:return travel(mix(-24,24,t),5.58,.97,.01)
 case 57:return travel(mix(-7,10,t),mix(-10,-4.9),1.27,2.32,.84,.1,39)
 case 58:return travel(mix(-9,9,t),1.16,.42,2.2,.44,1.16,40)
 case 59:return travel(mix(-9,9,t),mix(-5.9,6.6),1.08,5.48,.77,0,41)
 case 60:return travel(mix(-6,6,t),mix(3.4,-7.2),.51,5.31,1.23,0,37)
 case 61:return travel(mix(-8,8,t),mix(15,-15,t),1.14,5.58,.79,0,43)
 case 62:return orbit(mix(-79,92),6.08,1,1.14,36,0,mix(-5,5,t))
 case 63:return travel(mix(-9,9,t),0,9.45,.001,.72,.32,40)
 case 64:return shotAt(0,1,6,0,1,0,34,90*s)
 case 65:return shotAt(0,1,9,0,1,0,zoom(11,55))
 case 66:return shotAt(0,1.23,6,0,1.23,0,zoom(46,10,smooth((t-.39)/.15)))
 case 67:return shotAt(0,1.57,6.8,0,1.57,0,zoom(10,47,smooth((t-.3)/.17)))
 case 68:return shotAt(0,1.2,8.04,0,1.13,0,zoom(44,14,.33*smooth((t-.05)*5)+.33*smooth((t-.4)*5)+.34*smooth((t-.75)*5)))
 case 69:return shotAt(0,.92,6.9,0,1.15,0,zoom(46,20,yoyo))
 case 70:{const d=mix(3.65,10);return shotAt(0,.78,d,0,.78,0,vert(d,2.01))}
 case 71:return pan(mix(26,0),1.12,6.42,1,0,zoom(50,18))
 case 72:return shotAt(-.37,1.5,mix(8.2,3.78),0,1.51,0,zoom(44,19))
 case 73:return shotAt(0,mix(3.45,16),.001,0,1.07,0,45)
 case 74:return orbit(-31+360*t,mix(5.2,10.8,t),mix(1.47,8.2,t),1.14,44)
 case 75:{const a=t*PI*2;return shotAt(7*sin(a),1.19+4.8*yoyo,7.9*cos(a)-3,0,1.19,0,37)}
 case 76:return shotAt(0,mix(13,.6,s),mix(9,4.3),0,1.08,0,41)
 case 77:return shotAt(mix(-13,13,t),3.17,.23,mix(-13,13,t)+3.9,0,.23,0+53)
 case 78:{const z=mix(8,-8,t);return shotAt(0,7.3,z,0,0,z-.001,51)}
 case 79:return shotAt(0,mix(13,4.29),.02,0,.64,0,53,-252*u)
 case 80:{const z=mix(10.26,-4.87,t),x=.76*cos(t*PI*2);return shotAt(x,1.06+.58*cos(PI*t),z,x*.52,.94,z-5,60,18*cos(PI*2*t))}
 case 81:return shotAt(0,mix(-2.1,3),6.03,0,mix(.93,4.02),0,47)
 case 82:return shotAt(.2+j(1)*.17,1.36+j(2)*.086,3.86+.16*j(3),.075*j(4),1.21+.075*j(5),0,33,j(6)*1.8)
 case 83:{const z=mix(12,2.4,t),a=PI*time*3.37;return shotAt(.113*sin(a),1.27+.097*sin(2*a),z,0,1.16+.09*cos(2*a),0,53,2.4*sin(a))}
 case 84:return shotAt(0,1.15,5.7,0,1,0,35,-24*s)
 case 85:return shotAt(0,1.07,6.7,0,1.07,0,39,360*u)
 case 86:return shotAt(0,1.15,7.4,0,1.17,0,38,30*sin(2*t*PI))
 case 87:{const k=Math.exp(-4*(t-.3))*smooth((t-.27)*37);return shotAt(.12*k*j(0,9),1.2+.23*k*j(1,9),6.8-.65*k,.18*k*j(2,8),1.09+.26*k*j(3,8),0,35,4.2*k*j(4,7))}
 case 88:return shotAt(0,1.18,mix(13.34,2.17,Math.min(1,Math.floor(t*15)/14)),0,1.18)
 case 89:return travel(mix(-9,9,t),3.87,.92,4.53,.77,.3,39,-17)
 case 90:return travel(mix(-25,25,t),3.25,.79,1.33,.68,1.34,62)
 case 91:{let a=smooth((t-.48)/.52);return orbit(-88*a,mix(11.52,5.8,smooth(t/.55)),1.29,1.18,37)}
 case 92:return orbit(mix(-53,68),4.72,mix(.24,5.8),1.12,37)
 case 93:return orbit(mix(-143,188),mix(11.12,4.58),mix(4.87,.63),1.18,39)
 case 94:return orbit(mix(9,-282),mix(2.57,8.94),mix(1.43,3.81),1.13,37)
 case 95:return shotAt(0,mix(.24,3.82),mix(10.3,3.43),0,.89)
 case 96:return shotAt(mix(-3.24,3.24),1.37,7,0,1.11,0,zoom(46,19))
 case 97:{const z=mix(10,-6.5,t);return shotAt(1.77,1.18,z,0,1.02,0,53)}
 case 98:{let a=smooth(t/.49),z=mix(9.7,3.46,smooth((t-.42)/.58));return shotAt(0,1.21,z,z*tan(-56*(1-a)*D),1.21,0,40)}
 case 99:return travel(mix(-10,10,t),1.54,1.22,6.44,mix(3.89,.83,smooth(t/.46)),.46,36)
 case 100:return shotAt(0,1.36,mix(8.45,2),0,1.36,0,36,185*s)
 // Film vocabulary. action = scene time, independent of the camera clock.
 case 101:{
  const action=t<.24?.07+.43*smooth(t/.24):t>.76?.5+.43*smooth((t-.76)/.24):.5
  const x=12*(action-.5),a=mix(76,-79,smooth((t-.125)/.75))
  return {...orbit(a,6.04,1.43+.24*sin(PI*t),.92,37,0,x),action}
 }
 case 102:{
  const z=mix(-8,8,t)
  return {...shotAt(0,1.65,z+2.04,0,1.53,z,32,0,0,z),pose:{lift:.016}}
 }
 case 103:return orbit(mix(-45,97),mix(3.35,2.71),mix(.15,.78),mix(1.04,1.42),46)
 case 104:{
  const a=smooth((t-.12)/.72)
  return {...shotAt(0,mix(1.53,1.76,a),mix(4.38,1.21,a),0,mix(1.42,1.74,a),.11,34,0,0,0,-.57+.6*smooth(t/.44)),pose:{lean:.17-.26*smooth(t/.5)}}
 }
 case 105:return shotAt(0,1,mix(13.53,3.52,t),0,1,0,56)
 case 106:{const x=mix(-10.4,10.4,t);return shotAt(x,1.77,6.7,x,1.77,0,33)}
 case 107:{
  const heading=.56*sin(t*PI*2.26)+j(2)*.15,z=mix(-6,5,t),x=.7*sin(t*PI*2),roll=.15*sin(PI*t*2.6)
  const lift=.14+.07*cos(time*5.1)
  return {...shotAt(x+sin(heading)*1.16,1.56+lift,z+cos(heading)*1.16,x,1.61+lift,z,47,-roll/D,x,z,heading),pose:{lift,roll}}
 }
 case 108:{
  const k=Math.floor(t*48)/48,z=mix(-4,4,k),a=k*PI*2.32
  return {...shotAt(z*.32+sin(a)*3,1.43,z+2.12,0,1.41,z,36,0,0,z,1.01*sin(a)),time:k*6,step:k}
 }
 case 109:{
  const x=mix(-.44,6.14,t)
  return {...shotAt(x,1.14,3.84,x,1.14,0,39),layer:t>=.5?1:0,cut:1-smooth((Math.abs(t-.5)-.018)/.048)}
 }
 case 110:return {...shotAt(0,.53,.885,0,1.8,.009,53),pose:{lean:.12*smooth((t-.39)/.31)},lid:smooth((t-.07)/.49)}
 case 111:{const x=mix(-6.6,6.4,t);return shotAt(x-3.36,.37,.84,x,.75,.02,43,0,x)}
 case 112:{const x=mix(-6.72,6.72,t),a=mix(-66,57,u);return orbit(a,3.9+.75*sin(t*PI),mix(.95,1.64),1,40,0,x)}
 case 113:{
  const z=mix(10,-5.16,t),x=.6*sin(t*PI*3.25)
  return shotAt(x,.73+.17*j(7)+.17*sin(PI*t*5),z,-.58*sin(t*PI*3.25),.97+.2*j(2),z-4.18,71,11*j(3)+9*cos(t*PI*3.25))
 }
 case 114:return shotAt(0,mix(.7,3.72),mix(2.94,1.15),0,mix(.65,3.46),-4.6,41)
 case 115:{const z=mix(12.53,2.15,t);return shotAt(0,1,z,0,1,0,50)}
 case 116:{
  const a=mix(82,-82),d=3.6+3.15*sin(t*PI),x=d*sin(a*D),z=d*cos(a*D)
  return shotAt(x,1.36+.21*j(0,.56),z,.7*sin(t*2*PI),1.25+.09*j(3,.81),.06,49,1.4*j(3,.81))
 }
 case 117:case 131:case 133:{
  const x=id===133?mix(-1.04,-.59):-.87
  return {...shotAt(x,.76,id===133?mix(8.83,6.94):7.26,-.08,1.16,.18,38),
    near:1.16,far:7.35,focus:id===131?1/(mix(1/1.16,1/7.35,smooth((t-.23)/.55))):7.35}
 }
 case 118:return shotAt(0,.59,4.5,0,.59,0,31)
 case 119:{const x=mix(-14,14,t);return shotAt(0,.95,10.18,x,.68,0,16.7,0,x)}
 case 120:return shotAt(-2.4+.14*sin(t*7),.105+.033*cos(t*13),mix(9,2.5,t),0,1.01,0,39,1.4*j(9))
 case 121:{const z=mix(6.1,.76);return shotAt(0,mix(9.3,1.43),z,.037,1.23,-.123,mix(39,28))}
 case 122:{
  const x=mix(-17,17,t),a=mix(32,178),r=5.2+4*yoyo
  return shotAt(x+sin(a*D)*r,1.49+6.92*yoyo,cos(a*D)*r,x,.71,0,43,0,x)
 }
 case 123:{
  const z=mix(10.31,-6.6,t),a=smooth((t-.61)/.39)*PI*.98
  const h=.84+2.16*(1-smooth(t/.43))+2.2*smooth((t-.64)/.36)
  return shotAt(.36*sin(t*PI*2),h,z,4.3*sin(a),.97,z-4.3*cos(a),49)
 }
 case 124:{
  let x=mix(-3.9,4.8,t)
  return {...shotAt(x,1.33,1.02,x-.1*sin(PI*t),1.33,0,58),layer:t>=.5?1:0,cut:1-smooth((Math.abs(t-.5)-.012)/.045)}
 }
 case 125:{const x=mix(-6,6,t);return shotAt(x+.48,1.27,4.15,x+.21,1.02,0,33,0,x)}
 case 126:return shotAt(0,1,mix(12,3.23,t),0,1,0,49,360*smooth((t-.14)/.74))
 case 127:{const z=mix(9.6,3.21,t);return shotAt(.34*sin(t*PI*2.6),1.44+.08*j(1),z,1.05*sin(PI*t*2.2+.47),1.44+.8*sin(t*PI*2.9),z-4,49,17*sin(t*PI*3.27)+4*j(3))}
 case 128:{const d=mix(13,1.7,smooth((t-.09)/.81));return shotAt(0,2.36+d,.001,0,2.36,0,vert(d,1.49))}
 case 129:{const x=mix(-14,14,t);return shotAt(0,15,.01,0,0,0,52,0,x)}
 case 130:return shotAt(-.41,.09,mix(6.01,1.57),.4,2.15,0,61,-3)
 case 132:{const x=mix(-16,16,t);return shotAt(x*.58,12,8.45,x*.58,0,0,42,0,x)}
 case 134:{const z=mix(11.42,2.82);return shotAt(.21*sin(t*2*PI),1.06,z,0,1,.05,94)}
 case 135:return shotAt(mix(-.364,.043),mix(1.23,1.12),mix(.83,.171,t),.048,1.12,-.18,58)
 case 136:{
  const cut=Math.min(3,Math.floor(t*4)),v=smooth((t*4-cut-.14)/.58)
  const p=[[3.9,.83,4.23,1.86,.64,.66],[-.45,.49,3.39,1.18,.44,.95],[-4,.71,2.5,-2,.62,.76],[5.63,1.23,4.01,0,.69,0]][cut]
  return {...shotAt(...p,cut===3?zoom(56,32,v):zoom(38,10,v)),segment:cut}
 }
 case 137:case 138:case 142:{
  const action=id===137?(t<.24?t/.24*.372:t<.78?.372+(t-.24)/.54*.194:.566+(t-.78)/.22*.434):id===138?.285+t*.305:.94-.86*t
  const x=12*(action-.5)
  return {...shotAt(id===142?3.5:1.2,1.02,id===138?5.84:6.1,x,.82,0,id===138?31:46,0,x),action}
 }
 case 139:{const x=mix(-16,16, .5+.5*Math.tanh((t-.5)*4.6)/Math.tanh(2.3));return shotAt(.66*x,1.16,7.62,x*.64,.79,0,49,0,x)}
 case 140:{const k=Math.floor(t*96)/96;return {...orbit(15+171*k,8.4,1.6+.24*k,1.05,41),time:k*140,blend:smooth((t-.16)/.7)}}
 case 141:{const k=Math.min(1,t/.68);return {...shotAt(1.72*(1-k),1.68,mix(3.6,1.43,k),0,1.61,0,35,0,0,0,mix(-.92,0,smooth(k))),time:k*4.76}}
 case 143:{
   return t<.5?{...shotAt(0,1,mix(7.81,3.88,t*2),0,1,0,36),layer:0}:
    {...shotAt(0,1.38,mix(3.88,7.81,2*t-1),0,1.38,0,36),layer:1}
 }
 case 144:{const x=mix(-8,8,t);return {...travel(x,t<.5?-1.3:4.6,t<.5?.89:1.19,t<.5?6.49:4.89,.73,.5,38),segment:t<.5?0:1}}
 case 145:{
  const v=smooth((t-.34)/.32),a=t<.5?158*v:-158*(1-v)
  return {...pan(a,1.2,6.29,1,0,45),layer:t<.5?0:1,smear:Math.sin(v*PI)}
 }
 case 146:{
  const step=Math.min(4,Math.floor(t*5)),x=mix(-.75,1.06,t)
  return {...shotAt(x,1.65,7.6-step*1.16-t*1.83,0,1.55,0,36,0,0,0,.15-t*.62),segment:step}
 }
 case 147:return {...shotAt(0,1.26,mix(8.6,5.24),0,1.12,0,38),blend:smooth((t-.35)/.31)}
 case 148:{const x=mix(-12,12,t);return {...travel(x,-5.99,1.19,2.58,.78,0,53),second:travel(x,4.82,.9,3.18,.72,0,47)}}
 case 149:{const x=mix(-22,22,t),a=mix(54,-59)
  return orbit(a,5.61+.9*yoyo,.49+4.15*yoyo,.76,43,0,x)}
 case 150:{
  const sign=t<.5?1:-1;return {...shotAt(-2.17*sign,1.26,1.1,.61*sign,1.11,0,37),segment:t<.5?0:1}
 }
 default:throw new Error('Unknown shot '+id)
 }
}

window.CINE_PATHS = Object.fromEntries(shots.map(({id}) => [String(id).padStart(3,"0"), t=>sample(id,t)]));
})();
