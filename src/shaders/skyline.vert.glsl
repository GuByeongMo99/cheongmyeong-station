in vec3 orientation;
in vec4 finishID;
in vec4 cells;
out vec3 here,normal0;
centroid out vec2 grid;
flat out vec3 paint,extent;
flat out int zoning;
void main(){
  here=position;
  normal0=orientation.xyz;
  paint=finishID.rgb*(1./255.);
  paint=paint*paint;
  grid=vec2(mod(cells.w,2.),floor(cells.w*.5))*cells.xy;
  extent=cells.xyz;
  zoning=int(finishID.a);
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
