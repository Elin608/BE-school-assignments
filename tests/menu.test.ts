// EASY · Menu API · Tasks E1, E2, E3
import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { z } from 'zod'
import { createApp } from '../src/app'
import { DishSchema } from '../src/menu'
import e from 'express'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

describe('E1 · GET /api/menu', () => {
  // Example to get you started
  it('returns all four dishes in the promised shape', async () => {
    const res = await request(app).get('/api/menu')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(4)
    expect(() => z.array(DishSchema).parse(res.body)).not.toThrow()
  })

  it('returns one dish by id',
    async () => {
      const res = await request(app).get('/api/menu/4')

      expect(res.status).toBe(200)
      expect(() => DishSchema.parse(res.body)).not.toThrow()
      expect(res.body.id).toBe(4)
      expect(res.body.name).toBe('Cloudberry Parfait')
    }
  )
  it.each(['99', 'abc', '0'])(
    'returns 404 for invalid id %s',
    async (id) => {
      const res = await request(app).get(`/api/menu/&{id}`)

      expect(res.status).toBe(404)
      expect(res.body.error).toBe('Dish not found')

    }
  )
})

describe('E2 · POST /api/menu', () => {
  it('creates a dish and returns 201',
    async () => {
      const dish = {
        name: 'panncakes',
        price: 79,
        category: 'MAIN',
      }
      const res = await request(app).post('/api/menu').send(dish)
      expect(res.body.id).toBe(5)
      expect(res.body.vegetarian).toBe(false)

      const menu = await request(app).get('/api/menu')

      expect(menu.status).toBe(200)
      expect(menu.body).toHaveLength(5)
      expect(res.status).toBe(201)
      expect(() => DishSchema.parse(res.body)).not.toThrow()
    })
  it('returns 400 for an unknow category', async () => {
    const dish = {
      name: 'panncakes',
      price: 79,
      category: 'Kids meny',
    }
    const res = await request(app).post('/api/menu').send(dish)
    expect(res.status).toBe(400)
    expect(res.body.issues).toHaveProperty('category')
  }
  )
  it.each([-79, "210", 79.5])(
    'returns 400 for an invalid price %s',
    async (price) => {
      const dish = {
        name: 'panncakes',
        price: price,
        category: 'MAIN',
      }
      const res = await request(app).post('/api/menu').send(dish)
      expect(res.status).toBe(400)
      expect(res.body.issues).toHaveProperty('price')
    }
  )
  it('returns 400 for an invalid name', async () => {
    const dish = {
      name: '',
      price: 79,
      category: 'MAIN'
    }
    const res = await request(app).post('/api/menu').send(dish)
    expect(res.status).toBe(400)
    expect(res.body.issues).toHaveProperty('name')
  }
  )
})

describe('E3 · GET /api/menu with filters', () => {
  it('filters by category', async () => {
    const res = await request(app).get('/api/menu?category=MAIN')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    expect(res.body.every((d: any) => d.category === 'MAIN')).toBe(true)
  })
  it('filters by vegetarian', async () => {
    const res = await request(app).get('/api/menu?vegetarian=true')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    expect(res.body.every((d: any) => d.vegetarian === true)).toBe(true)
  })
  it('filters by category and vegetarian', async () => {
    const res = await request(app).get('/api/menu?category=MAIN&vegetarian=true')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].name).toBe('Mushroom Risotto')
  })
  it('returns empty list when no dishes match', async () => {
    const res = await request(app).get('/api/menu?category=STARTER&vegetarian=true')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(0)
  })
  it.each([{category:'Snack'}, {vegetarian:'yes'}])(
    'returns 400 for invalid filter %o',
    async (filter) => {
      const res = await request(app).get(`/api/menu`).query(filter)
      expect(res.status).toBe(400)
    }
      )
})


