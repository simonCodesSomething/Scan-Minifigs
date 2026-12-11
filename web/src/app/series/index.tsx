import {ActivityIndicator,Text} from 'react-native';
import {Page,Grid,SeriesCard,s} from '../../components/CatalogUI';
import {useCatalog} from '../../components/useCatalog';
export default function SeriesDirectory(){const {data,loading,error}=useCatalog();return <Page><Text style={s.eyebrow}>SCAN. IDENTIFY. COLLECT.</Text><Text accessibilityRole="header" style={s.title}>Scannable LEGO® series</Text><Text style={s.body}>Explore compatible series and discover their figures.</Text>{loading?<ActivityIndicator color="#7CC6FA"/>:error?<Text style={s.body}>{error}</Text>:<><Text style={s.muted}>{data.length} supported series</Text><Grid columns={3}>{data.map(series=><SeriesCard key={series.id} series={series}/>)}</Grid></>}</Page>;}
