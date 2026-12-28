using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Collections.Generic;

// The application icon uses the same cobalt and gold orbital strokes at every
// resolution. Each size is rasterised separately and stored in an ICO container.
static class NightIcon {
    static byte[] Draw(int size){
        using(var canvas=new Bitmap(size,size,PixelFormat.Format32bppArgb))
        using(var g=Graphics.FromImage(canvas)){
            g.SmoothingMode=SmoothingMode.AntiAlias;
            g.ScaleTransform(size/256f,size/256f);
            using(var ink=new LinearGradientBrush(new Point(28,16),new Point(198,224),Color.FromArgb(50,111,199),Color.FromArgb(2,15,47))){
                g.FillEllipse(ink,8,8,240,240);
            }
            var random=new Random(1877);
            var blues=new[]{"#143D90","#4796E5","#102F6A","#0B1F55","#66A7E5","#2D70A9"};
            var golds=new[]{"#FECA53","#FFE790","#FFBC38","#FFF0BD","#E28F2D","#FFFAB7"};
            for(int i=0;i<465;i++){
                bool gold=i>=310;
                string[] palette=gold?golds:blues;
                Color col = ColorTranslator.FromHtml(palette[random.Next(palette.Length)]);
                float r=gold?64+random.Next(17):44+random.Next(77);
                using(var stroke=new Pen(Color.FromArgb(185,col),1+random.Next(6))){
                    stroke.StartCap=stroke.EndCap=LineCap.Round;
                    g.DrawArc(stroke,128-r,128-r,2*r,2*r,random.Next(360),4+random.Next(72));
                }
            }
            using(var circle = new GraphicsPath()){
                circle.AddEllipse(47,47,162,162);
                using(var light=new PathGradientBrush(circle)){
                    light.CenterColor=Color.FromArgb(255,255,208,56);
                    light.SurroundColors=new[]{Color.FromArgb(33,255,167,26)};
                    g.FillPath(light,circle);
                }
            }
            using(var star=new GraphicsPath()){
                star.AddBezier(128,21,141,101,155,115,225,128);
                star.AddBezier(225,128,155,141,141,155,128,235);
                star.AddBezier(128,235,115,155,101,141,31,128);
                star.AddBezier(31,128,101,115,115,101,128,21);
                g.FillPath(Brushes.LemonChiffon,star);
            }
            g.FillEllipse(Brushes.White,107,107,42,42);
            g.FillEllipse(Brushes.PaleGoldenrod,181,47,13,13);
            using(var stream=new MemoryStream()){canvas.Save(stream,ImageFormat.Png);return stream.ToArray();}
        }
    }
    public static void Main(string[] args){
        var sizes=new[]{16,20,24,32,40,48,64,96,128,256};
        var images=new List<byte[]>();
        using(var w=new BinaryWriter(File.Create(args[0]))){
            w.Write((ushort)0);w.Write((ushort)1);w.Write((ushort)sizes.Length);
            int offset=6+16*sizes.Length;
            foreach(int size in sizes){
                var img=Draw(size);images.Add(img);
                w.Write((byte)size);w.Write((byte)size);w.Write((ushort)0);w.Write((ushort)1);w.Write((ushort)32);
                w.Write(img.Length);w.Write(offset);offset+=img.Length;
            }
            foreach(var img in images)w.Write(img);
        }
    }
}
