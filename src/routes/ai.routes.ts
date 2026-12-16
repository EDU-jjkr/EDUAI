import { Router } from 'express'
import { aiGenerate, aiGenerateBinary, checkAiHealth } from '../services/ai.service'
import { authenticate } from '../middleware/auth'
import axios from 'axios'

const router = Router()

// Protected route for AI generation
router.post('/generate', authenticate, async (req, res) => {
    try {
        const result = await aiGenerate(req.body)
        res.json(result)
    } catch (err: any) {
        console.error('AI Generate Error:', err)
        res.status(503).json({
            error: err.message || 'AI temporarily unavailable'
        })
    }
})

router.post('/pptx', authenticate, async (req, res) => {
    const rawEngine = typeof req.body?.engine === 'string' ? req.body.engine.trim().toLowerCase() : ''
    const isGammaEngine = rawEngine === 'gamma' || rawEngine === 'advanced'
    const result = await aiGenerateBinary({
        route: '/api/deck/generate-deck-pptx',
        payload: req.body,
        timeout: isGammaEngine ? Math.max(parseInt(process.env.GAMMA_SERVICE_TIMEOUT || '180000', 10), 180000) : undefined,
    })

    if (!result.success || !result.data) {
        return res.status(503).json({
            error: result.message || 'AI temporarily unavailable'
        })
    }

    res.setHeader(
        'Content-Type',
        result.headers?.['content-type'] || 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    )
    if (result.headers?.['content-disposition']) {
        res.setHeader('Content-Disposition', result.headers['content-disposition'])
    }
    res.send(result.data)
})

// Proxy rendered Gamma PNG slides for cross-origin <img> tags
router.get('/gamma-assets/:gammaId/:filename', async (req, res) => {
    const { gammaId, filename } = req.params
    if (!/^[A-Za-z0-9_-]{3,80}$/.test(gammaId) || !/^slide_\d{2}\.png$/.test(filename)) {
        return res.status(400).json({ error: 'Invalid Gamma asset reference' })
    }

    const aiServiceUrl = process.env.AI_SERVICE_URL
    if (!aiServiceUrl) {
        return res.status(503).json({ error: 'AI service not configured' })
    }

    try {
        const upstream = await axios.get(
            `${aiServiceUrl.replace(/\/+$/, '')}/api/deck/gamma-assets/${encodeURIComponent(gammaId)}/${encodeURIComponent(filename)}`,
            { responseType: 'arraybuffer', timeout: 90000 }
        )
        res.setHeader('Content-Type', 'image/png')
        res.setHeader('Cache-Control', 'public, max-age=86400')
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
        res.send(Buffer.from(upstream.data))
    } catch (err: any) {
        const status = err?.response?.status === 404 ? 404 : 503
        res.status(status).json({
            error: status === 404 ? 'Gamma slide image not found' : 'Failed to load Gamma slide image'
        })
    }
})

// Public health check for AI service availability
router.get('/health', async (req, res) => {
    const isUp = await checkAiHealth()
    if (isUp) {
        res.json({ ai: 'up' })
    } else {
        res.status(503).json({ ai: 'down' })
    }
})

export default router
