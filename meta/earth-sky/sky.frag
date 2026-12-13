// Earth panorama. Palette in display sRGB, like the original moon.
varying vec3 ray;
uniform vec3 sunDir, moonDir, sunlight, lunarDir;
uniform float day, away, seconds;
uniform vec2 travel;
uniform vec4 horizonPlane;

float hash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
  a += dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float field(vec2 p) {
  mat2 m = mat2(1.72,1.21,-1.21,1.72);
  float v = .51*noise2(p);
  p=m*p+7.; v+=.26*noise2(p);
  p=m*p+9.; v+=.135*noise2(p);
  p=m*p+3.; v+=.065*noise2(p);
  return v+.03*noise2(m*p);
}
float crater(vec2 p, vec2 center, float radius) {
  float x = length(p-center)/radius;
  return smoothstep(.66,1.,x)-smoothstep(1.,1.28,x)-.85*(1.-smoothstep(.68,.97,x));
}
void main(){
  vec3 d = normalize(ray);
  // Signed height above the camera's tangent cone, in direction space.
  float elevation = dot(d,horizonPlane.xyz) + horizonPlane.w;
  float h = max(0.,elevation);
  float dusk = 1.-smoothstep(.01,.24,abs(sunlight.y));
  float ds = length(d-sunDir), dm = length(d-moonDir);
  float warm = dusk*(.18+.82*exp(-ds*ds*1.5));
  vec3 horizon = mix(vec3(.145,.235,.365),vec3(.81,.93,1.),day);
  horizon = mix(horizon,vec3(1.,.59,.32),warm);
  vec3 mid = mix(vec3(.048,.087,.19),vec3(.23,.64,.90),day);
  mid = mix(mid,vec3(.72,.40,.54),warm*.63);
  vec3 sky = mix(horizon,mid,1.-exp(-h*6.));
  sky = mix(sky,mix(vec3(.012,.024,.08),vec3(.055,.27,.64),day),smoothstep(.18,.93,h));
  sky = mix(sky,vec3(.012,.02,.047),away);

  float aa = max(.0001,length(fwidth(d))*.48);
  float rise = smoothstep(-.035,.012,sunlight.y);
  float halo = (.40*exp(-ds*6.)+.55*exp(-ds*32.)+.42*exp(-ds*80.))*rise*(1.-.88*away);
  sky = mix(sky,mix(vec3(1.,.94,.74),vec3(1.,.78,.32),dusk),min(.84,halo));
  // Let the warm limb fade into the aureole without a darker ring.
  float feather = .0013 + .00085*dusk + aa;
  vec3 limb = mix(vec3(1.,.965,.81),vec3(1.,.815,.465),dusk);
  vec3 solar = mix(vec3(1.,1.,.94),limb,smoothstep(.004,.020,ds));
  sky = mix(sky,solar,rise*(1.-smoothstep(.0175-feather,.0175+feather,ds)));

  float phase = .5-.5*dot(normalize(sunlight),lunarDir);
  float up = smoothstep(-.014,.005,moonDir.y);
  float night = max(1.-day,away);
  sky += vec3(.49,.68,1.)*phase*night*up*(.22*exp(-dm*10.)+.45*exp(-dm*39.));
  if(dm < .019+aa && up>0.){
    vec3 east = normalize(cross(moonDir,vec3(0,1,0)));
    vec3 north = cross(east,moonDir);
    vec2 p = vec2(dot(d,east),dot(d,north))/.019;
    vec3 n = east*p.x+cross(east,lunarDir)*p.y-lunarDir*sqrt(max(0.,1.-dot(p,p)));
    float light = dot(n,normalize(sunlight));
    float maria = smoothstep(.44,.65,field(p*2.1+12.));
    float relief = crater(p,vec2(.42,.3),.22)+crater(p,vec2(-.27,-.53),.14)
                 + crater(p,vec2(-.54,.21),.29)+crater(p,vec2(.59,-.26),.09);
    float rock = .99-.23*maria+.12*relief+.09*(noise2(p*18.)-.5);
    vec3 lit = vec3(1.,.99,.92)*rock*(.82+.22*sqrt(max(light,0.)));
    lit = mix(lit, max(sky,vec3(.99,.98,.96)*(.8+.2*rock)),.9*(1.-night));
    // Earthshine adds faint light on top of the sky so the unlit face never looks darker than the atmosphere in front of it.
    vec3 dark = sky + vec3(.055,.08,.125)*rock*night*(1.-.7*dusk);
    sky = mix(sky,mix(dark,lit,smoothstep(-.045,.055,light)),up*(1.-smoothstep(.019-aa,.019+aa,dm)));
  }

  // Curved cloud deck. The daylight rim samples the same field towards the light.
  if(elevation>-.018 && away<1.){
    vec2 q = d.xz/(.19+h);
    vec2 drift = travel + seconds*vec2(.006,.001);
    vec2 p = q*1.34+drift;
    float mass = field(p);
    vec2 wisps = q*vec2(.52,2.8)+drift*.42;
    float veil = smoothstep(.56,.82,.65*noise2(wisps)+.35*noise2(wisps*2.3));
    sky = mix(sky,mix(vec3(.29,.37,.54),vec3(1.),day),veil*.31*(1.-away)*smoothstep(.03,.31,h));
    float coverage = smoothstep(.515,.563,mass)*smoothstep(-.018,.055,elevation)*(1.-away);
    if(coverage>0.){
      float shadow = field(p+.12*sunDir.xz);
      float edge = clamp(.52+(mass-shadow)*3.2+(.61-mass)*2.8,0.,1.);
      vec3 base = mix(vec3(.07,.11,.21),vec3(.50,.67,.84),day);
      vec3 top = mix(vec3(.25,.34,.52),vec3(1.,1.,.99),day);
      base = mix(base,vec3(.44,.32,.51),dusk*.78);
      top = mix(top,vec3(1.,.72,.47),dusk);
      vec3 cloud = mix(base,top,edge);
      cloud += vec3(1.,.77,.48)*halo*.18;
      sky = mix(sky,cloud,coverage*(.57+.4*smoothstep(.0,.16,h))*(1.-.78*exp(-min(ds,dm)*min(ds,dm)*260.)));
    }
  }
  gl_FragColor=vec4(sky,1.);
}
