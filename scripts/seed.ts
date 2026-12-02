import 'dotenv/config'
import { randomBytes, scryptSync } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { RelationType } from '@prisma/client'
import { db } from '../lib/database/client'
import branches from '../prisma/fixtures/taxonomy.json'
import resources from '../prisma/fixtures/resources.json'

interface SourcePaper {
  title: string
  shortTitle: string
  abstract?: string
  authors: string[]
  publicationYear: number
  publicationDate?: string | null
  preprintDate?: string
  venue: string
  doi?: string
  url: string
  pdfUrl?: string
  codeUrl?: string
  arxivId?: string
  openAlexId?: string
  keywords?: string[]
  paperType: string
  citationCount?: number
  metadataSource: string
  metadataVerifiedAt: string
  directions: string[]
  method: string | null
}
interface SourceRelation {
  source: string
  target: string
  relationType: string
  evidence: string
  evidenceSource: string
}

const slug = (value: string) =>
  value.toLowerCase().replaceAll('&', 'and').replace(/\W+/g, '-').replace(/^-|-$/g, '')
const date = (text?: string | null) => (text ? new Date(text + 'T00:00:00Z') : null)
const sourceId = (map: Map<string, string>, name: string) => {
  const id = map.get(name)
  if (!id) throw new Error('Unknown seed reference ' + name)
  return id
}

async function seed() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase()
  const password = process.env.OWNER_PASSWORD
  if (!email || !password || password.length < 12) {
    throw new Error('Set OWNER_EMAIL and an OWNER_PASSWORD of at least 12 characters.')
  }
  const fixture: { papers: SourcePaper[]; relations: SourceRelation[] } = JSON.parse(
    await readFile('prisma/fixtures/bibliography.json', 'utf8'),
  )
  const salt = randomBytes(18).toString('hex')
  const owner = await db.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: 'Atlas Researcher',
      passwordHash: salt + ':' + scryptSync(password, salt, 64).toString('hex'),
    },
  })
  const ownerId = owner.id

  await db.$transaction(
    async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`
      if (await tx.auditLog.findFirst({ where: { ownerId, action: 'PILOT_ENRICH_V2' } })) {
        console.log('Pilot V2 corpus already synchronized. Existing workspace edits are preserved.')
        return
      }

      let domain = await tx.domain.findFirst({
        where: { ownerId, slug: 'remote-sensing-segmentation' },
      })
      if (!domain) {
        domain = await tx.domain.create({
          data: {
            ownerId,
            name: 'Remote Sensing Image Segmentation',
            slug: 'remote-sensing-segmentation',
            description:
              'Curated scientific knowledge atlas tracing semantic segmentation, cross-domain generalization, multimodal Earth observation fusion, change detection, and geospatial foundation models.',
            icon: 'Orbit',
            color: '#38BDF8',
          },
        })
      } else {
        domain = await tx.domain.update({
          where: { id: domain.id },
          data: {
            description:
              'Curated scientific knowledge atlas tracing semantic segmentation, cross-domain generalization, multimodal Earth observation fusion, change detection, and geospatial foundation models.',
          },
        })
      }
      const domainId = domain.id

      const directionIds = new Map<string, string>()
      for (const [index, branch] of branches.entries()) {
        const parentSlug = slug(branch.name)
        let parent = await tx.direction.findUnique({
          where: { domainId_slug: { domainId, slug: parentSlug } },
        })
        if (!parent) {
          parent = await tx.direction.create({
            data: {
              ownerId,
              domainId,
              name: branch.name,
              description: branch.description,
              color: branch.color,
              slug: parentSlug,
              sortOrder: index,
            },
          })
        } else {
          parent = await tx.direction.update({
            where: { id: parent.id },
            data: {
              description: parent.description || branch.description,
              color: branch.color,
              sortOrder: index,
            },
          })
        }
        directionIds.set(branch.name, parent.id)
        for (const [order, name] of branch.children.entries()) {
          const childSlug = slug(name)
          let child = await tx.direction.findUnique({
            where: { domainId_slug: { domainId, slug: childSlug } },
          })
          if (!child) {
            child = await tx.direction.create({
              data: {
                ownerId,
                domainId,
                parentId: parent.id,
                name,
                color: branch.color,
                slug: childSlug,
                sortOrder: order,
              },
            })
          } else if (child.color !== branch.color) {
            child = await tx.direction.update({
              where: { id: child.id },
              data: { color: branch.color },
            })
          }
          directionIds.set(name, child.id)
        }
      }

      const paperIds = new Map<string, string>()
      const methodIds = new Map<string, string>()
      const datasetIds = new Map<string, string>()
      const benchmarkIds = new Map<string, string>()

      for (const row of fixture.papers) {
        const { directions, method, metadataVerifiedAt, publicationDate, preprintDate, ...record } = row
        const publicationVenue = await tx.publicationVenue.upsert({
          where: { ownerId_name: { ownerId, name: row.venue } },
          create: { ownerId, name: row.venue },
          update: {},
        })

        let existing =
          (row.doi ? await tx.paper.findUnique({ where: { ownerId_doi: { ownerId, doi: row.doi } } }) : null) ||
          (await tx.paper.findFirst({
            where: { ownerId, domainId, shortTitle: row.shortTitle },
          })) ||
          (await tx.paper.findFirst({
            where: { ownerId, domainId, title: row.title },
          }))

        if (!existing) {
          existing = await tx.paper.create({
            data: {
              ...record,
              keywords: record.keywords ?? [],
              ownerId,
              domainId,
              venueId: publicationVenue.id,
              verificationStatus: 'VERIFIED',
              metadataVerifiedAt: new Date(metadataVerifiedAt),
              publicationDate: date(publicationDate),
              preprintDate: date(preprintDate),
              authorRecords: {
                connectOrCreate: row.authors.map(name => ({
                  where: { ownerId_name: { ownerId, name } },
                  create: { ownerId, name },
                })),
              },
            },
          })
        } else {
          existing = await tx.paper.update({
            where: { id: existing.id },
            data: {
              abstract: existing.abstract || record.abstract || null,
              keywords: existing.keywords.length ? existing.keywords : record.keywords ?? [],
              codeUrl: existing.codeUrl || record.codeUrl || null,
              pdfUrl: existing.pdfUrl || record.pdfUrl || null,
              arxivId: existing.arxivId || record.arxivId || null,
              openAlexId: existing.openAlexId || record.openAlexId || null,
              preprintDate: existing.preprintDate || date(preprintDate),
              citationCount: record.citationCount ?? existing.citationCount,
              metadataVerifiedAt: new Date(metadataVerifiedAt),
            },
          })
        }

        for (const dirName of directions) {
          const dirId = sourceId(directionIds, dirName)
          await tx.paperDirection.upsert({
            where: { paperId_directionId: { paperId: existing.id, directionId: dirId } },
            create: {
              paperId: existing.id,
              directionId: dirId,
              classificationSource: 'SOURCE_GUIDED_SEED',
              confirmed: false,
            },
            update: {},
          })
        }

        if (method) {
          const model = await tx.method.upsert({
            where: { domainId_name: { domainId, name: method } },
            create: { ownerId, domainId, name: method, category: method },
            update: {},
          })
          methodIds.set(method, model.id)
          await tx.paperMethod.upsert({
            where: { paperId_methodId: { paperId: existing.id, methodId: model.id } },
            create: { paperId: existing.id, methodId: model.id },
            update: {},
          })
        }

        paperIds.set(row.shortTitle, existing.id)
      }

      for (const { papers, ...record } of resources.datasets) {
        const dataset = await tx.dataset.upsert({
          where: { domainId_name: { domainId, name: record.name } },
          create: {
            ...record,
            ownerId,
            domainId,
            url: record.officialSource,
            metadataSource: record.metadataSource || record.officialSource,
            verificationStatus: 'VERIFIED',
          },
          update: {
            description: record.description,
            category: record.category,
            modality: record.modality,
            resolution: record.resolution ?? undefined,
            numberOfImages: record.numberOfImages ?? undefined,
            classes: record.classes,
            annotationType: record.annotationType,
            geographicCoverage: record.geographicCoverage ?? undefined,
            officialSource: record.officialSource,
            url: record.officialSource,
            metadataSource: record.metadataSource || record.officialSource,
          },
        })
        datasetIds.set(dataset.name, dataset.id)
        for (const [paperName, usage] of papers) {
          const pid = sourceId(paperIds, paperName)
          await tx.paperDataset.upsert({
            where: { paperId_datasetId: { paperId: pid, datasetId: dataset.id } },
            create: { paperId: pid, datasetId: dataset.id, usage },
            update: { usage },
          })
        }
      }

      for (const { papers, datasets, ...record } of resources.benchmarks) {
        const benchmark = await tx.benchmark.upsert({
          where: { domainId_name: { domainId, name: record.name } },
          create: {
            ...record,
            ownerId,
            domainId,
            papers: { connect: papers.map(name => ({ id: sourceId(paperIds, name) })) },
            datasets: { connect: datasets.map(name => ({ id: sourceId(datasetIds, name) })) },
          },
          update: {
            description: record.description,
            task: record.task,
            evaluationProtocol: record.evaluationProtocol,
            metrics: record.metrics,
            officialUrl: record.officialUrl,
            papers: { set: papers.map(name => ({ id: sourceId(paperIds, name) })) },
            datasets: { set: datasets.map(name => ({ id: sourceId(datasetIds, name) })) },
          },
        })
        benchmarkIds.set(benchmark.name, benchmark.id)
      }

      const edges = [...fixture.relations, ...resources.relations]
      await tx.paperRelation.createMany({
        data: edges.map(r => ({
          ownerId,
          sourcePaperId: sourceId(paperIds, r.source),
          targetPaperId: sourceId(paperIds, r.target),
          relationType: r.relationType as RelationType,
          evidence: r.evidence,
          evidenceSource: r.evidenceSource,
          confidence: r.relationType === 'CITES' ? 1.0 : 0.95,
          verificationStatus: 'VERIFIED',
        })),
        skipDuplicates: true,
      })

      // Seed starter private researcher workspace records only if completely empty
      const [noteCount, ideaCount, collectionCount] = await Promise.all([
        tx.note.count({ where: { ownerId } }),
        tx.idea.count({ where: { ownerId } }),
        tx.collection.count({ where: { ownerId } }),
      ])

      if (noteCount === 0) {
        await tx.note.createMany({
          data: [
            {
              ownerId,
              paperId: sourceId(paperIds, 'CrossEarth'),
              title: 'CrossEarth & Geospatial Foundation Models — Reading Synthesis',
              kind: 'READING_NOTE',
              body:
                'Core insight: Earth-style injection and multi-task training let a single geospatial vision foundation model generalize across unseen sensors, resolutions, and continents without target fine-tuning.\n\nKey comparison: Benchmark against RingMo and Scale-MAE across LoveDA, OpenEarthMap, and Inria Aerial.\n\nOpen question: How much accuracy drops when shifting from optical RGB to X-band SAR (OpenEarthMap-SAR)?',
            },
            {
              ownerId,
              paperId: sourceId(paperIds, 'SegEarth-OV'),
              title: 'Training-Free Open-Vocabulary RS Segmentation Review',
              kind: 'LITERATURE_REVIEW',
              body:
                'SegEarth-OV identifies feature upsampling distortion in CLIP for overhead small objects and introduces SimFeatUp without retraining.\n\nContrast with FreeMix (open-vocabulary domain generalization) and RMSIN (referring expressions for rotated multi-scale geospatial targets).',
            },
            {
              ownerId,
              paperId: sourceId(paperIds, 'Scale-MAE'),
              title: 'GSD-Aware Positional Encoding Ablation Protocol',
              kind: 'EXPERIMENT_PLAN',
              body:
                '1. Fix encoder backbone (ViT-L) pretrained with GSD scale encoding.\n2. Evaluate zero-shot & linear-probe mIoU across 0.25m (OpenEarthMap) vs 4m (GID) resolution gap.\n3. Track small-object boundary F1 on buildings and narrow roads.',
            },
          ],
        })
      }

      if (ideaCount === 0) {
        const starterIdeas = [
          {
            title: 'GSD-Conditioned Optical-to-SAR Feature Alignment for All-Weather Mapping',
            status: 'Exploring',
            body:
              'Hypothesis: Conditioning cross-modal adapters on physical ground sampling distance (GSD) and incidence angle improves zero-shot Optical → SAR transfer on OpenEarthMap-SAR without paired supervision.',
            papers: ['OpenEarthMap-SAR', 'Scale-MAE', 'MCANet'],
            directions: ['RGB + SAR', 'Cross-sensor Generalization'],
            datasets: ['OpenEarthMap-SAR', 'OpenEarthMap'],
            benchmarks: ['OpenEarthMap-SAR • Cross-Sensor'],
          },
          {
            title: 'Promptable Open-Vocabulary Change Detection via Frozen Vision-Language Encoders',
            status: 'Validating',
            body:
              'Combine SegEarth-OV training-free feature upsampling with bitemporal difference tokens (inspired by BIT) to detect arbitrary text-specified land-cover changes without dense change annotations.',
            papers: ['SegEarth-OV', 'BIT', 'Bi-SRNet'],
            directions: ['Open-Vocabulary Segmentation', 'Semantic Change Detection'],
            datasets: ['LEVIR-CD'],
            benchmarks: ['LEVIR-CD • Building Change'],
          },
          {
            title: 'Test-Time Style Calibration for Cross-City Building Extraction',
            status: 'Inbox',
            body:
              'Investigate lightweight batch-norm / layer-norm entropy minimization at test time to bridge architectural style shifts between European and North American cities in Inria Aerial.',
            papers: ['Inria Aerial', 'SCDA', 'CCDR'],
            directions: ['Test-time Adaptation', 'Cross-region Generalization'],
            datasets: ['Inria Aerial Image Labeling'],
            benchmarks: ['Inria Aerial • Cross-City Building'],
          },
          {
            title: 'Spectral-Spatial Adapter for Hyperspectral Foundation Model Transfer',
            status: 'Experimenting',
            body:
              'Evaluate low-rank spectral band adapters on top of SpectralGPT to enable transfer across varying sensor channel counts (Sentinel-2 vs Gaofen-2 vs hyperspectral airborne strips).',
            papers: ['SpectralGPT', 'SatMAE', 'MDL-RS'],
            directions: ['Hyperspectral Segmentation', 'Foundation Model-based Segmentation'],
            datasets: ['GID'],
            benchmarks: ['OpenEarthMap • Cross-Dataset'],
          },
        ]
        for (const item of starterIdeas) {
          await tx.idea.create({
            data: {
              ownerId,
              domainId,
              title: item.title,
              body: item.body,
              status: item.status,
              papers: { connect: item.papers.map(n => ({ id: sourceId(paperIds, n) })) },
              directions: { connect: item.directions.map(n => ({ id: sourceId(directionIds, n) })) },
              datasets: { connect: item.datasets.map(n => ({ id: sourceId(datasetIds, n) })) },
              benchmarks: { connect: item.benchmarks.map(n => ({ id: sourceId(benchmarkIds, n) })) },
            },
          })
        }
      }

      if (collectionCount === 0) {
        const starterCollections = [
          {
            name: 'Foundational Segmentation Backbones (2015–2022)',
            description: 'Core architectural milestones from FCN and U-Net through DeepLabv3+, SegFormer, UNetFormer, and Mask2Former.',
            papers: ['FCN', 'U-Net', 'DeepLab', 'PSPNet', 'DeepLabv3+', 'SETR', 'SegFormer', 'UNetFormer', 'Mask2Former'],
          },
          {
            name: 'Geospatial Foundation Models & Prompting',
            description: 'Self-supervised masked modeling, spectral pretraining, promptable segmentation, and domain-generalizable Earth observation backbones.',
            papers: ['SatMAE', 'RingMo', 'Scale-MAE', 'SAM', 'SpectralGPT', 'RSPrompter', 'CrossEarth'],
          },
          {
            name: 'Multimodal, Open-Vocabulary & Change Detection Frontiers',
            description: 'Emerging cross-sensor fusion (SAR/LiDAR/HSI), referring & open-vocabulary parsing, and semantic change detection.',
            papers: ['Beyond RGB', 'MDL-RS', 'MCANet', 'OpenEarthMap-SAR', 'RMSIN', 'SegEarth-OV', 'FreeMix', 'BIT', 'Bi-SRNet'],
          },
        ]
        for (const col of starterCollections) {
          await tx.collection.create({
            data: {
              ownerId,
              name: col.name,
              description: col.description,
              papers: { connect: col.papers.map(n => ({ id: sourceId(paperIds, n) })) },
            },
          })
        }
      }

      await tx.auditLog.create({
        data: {
          ownerId,
          action: 'PILOT_ENRICH_V2',
          entityId: domainId,
          entityType: 'Domain',
          details: {
            papers: fixture.papers.length,
            directions: directionIds.size,
            datasets: datasetIds.size,
            benchmarks: benchmarkIds.size,
            relations: edges.length,
          },
        },
      })
      console.log(
        `Synchronized V2 pilot corpus: ${paperIds.size} papers, ${directionIds.size} directions, ${datasetIds.size} datasets, ${benchmarkIds.size} benchmarks, ${edges.length} verified relations.`,
      )
    },
    { timeout: 120000 },
  )
}

seed()
  .catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
