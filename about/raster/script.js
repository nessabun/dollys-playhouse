var raster = new Raster('images/raster-hang.jpeg');
raster.visible = false;
var loaded = false;

raster.on('load', function() {
  raster.visible = true;
  loaded = true;
  onResize();
});

var lastPos = view.center;

function moveHandler(event) {
  if (!loaded || lastPos.getDistance(event.point) < 10)
    return;

  lastPos = event.point;

  var size = this.bounds.size.clone();
  var isLandscape = size.width > size.height;
  size /= isLandscape ? [2, 1] : [1, 2];

  var firstPath = new Path.Rectangle({
    point: this.bounds.topLeft.floor(),
    size: size.ceil(),
    onMouseMove: moveHandler
  });
  firstPath.fillColor = raster.getAverageColor(firstPath);

  var secondPath = new Path.Rectangle({
    point: isLandscape
      ? this.bounds.topCenter.ceil()
      : this.bounds.leftCenter.ceil(),
    size: size.floor(),
    onMouseMove: moveHandler
  });
  secondPath.fillColor = raster.getAverageColor(secondPath);

  this.remove();
}

function onResize() {
  if (!loaded)
    return;

  project.activeLayer.removeChildren();
  project.activeLayer.addChild(raster);
  raster.fitBounds(view.bounds, false);
  raster.position = view.center;

  var interactionArea = new Path.Rectangle({
    rectangle: view.bounds,
    onMouseMove: moveHandler
  });
  interactionArea.fillColor = new Color(0, 0, 0, 0.001);
}
