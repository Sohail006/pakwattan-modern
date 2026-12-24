import { Metadata } from 'next'
import dynamic from 'next/dynamic'
import TalentHuntHero from '@/components/talent-hunt/TalentHuntHero'
import StructuredData from '@/components/seo/StructuredData'
import { generateMetadata as generatePageMetadata } from '@/lib/seo/metadata'
import { generateBreadcrumbSchema } from '@/lib/seo/structuredData'
import SkeletonLoader from '@/components/ui/SkeletonLoader'

const TalentHuntSeason3Hub = dynamic(() => import('@/components/talent-hunt/TalentHuntSeason3Hub'), {
  loading: () => <SkeletonLoader variant="section" className="my-8" />,
})

export const metadata: Metadata = generatePageMetadata({
  title: 'Talent Hunt',
  description:
    `Bazm-e-Sukhan poetry competition, Talent Hunt Season 3 Stream 1, is scheduled for 15 January 2027 at Pak Wattan Havelian. View posters, past seasons, and register.`,
  keywords: 'bazm-e-sukhan, talent hunt with pak wattan season 3, poetry competition 15 january 2027, pak wattan, havelian',
  path: '/talent-hunt',
})

export default function TalentHuntPage() {
  const breadcrumbs = generateBreadcrumbSchema([
    { name: 'Home', url: 'https://pakwattan.edu.pk' },
    { name: 'Talent Hunt', url: 'https://pakwattan.edu.pk/talent-hunt' },
  ])

  return (
    <>
      <StructuredData data={breadcrumbs} />
      <div className="min-h-screen pb-20 md:pb-0">
        <TalentHuntHero />
        <TalentHuntSeason3Hub />
      </div>
    </>
  )
}
