import subprocess,sys
def download(x,z,width,size,name):
 xmin,xmax=[-121.754+(x+a*width/2)/87150 for a in (-1,1)]
 ymin,ymax=[38.54-(z+a*width/2)/111000 for a in (1,-1)]
 url=f'https://gis.wildlife.ca.gov/images/rest/services/Base_Remote_Sensing/NAIP_2022/ImageServer/exportImage?bbox={xmin},{ymin},{xmax},{ymax}&bboxSR=4326&imageSR=3857&size={size},{size}&format=jpg&adjustAspectRatio=false&dpi=96&f=image'
 subprocess.run(['curl','-fLsS','--max-time','60',url,'-o',name+'.jpg'],check=True)
if __name__=='__main__':download(-350,200,4200,int(sys.argv[1]),'aerial'+sys.argv[1])
