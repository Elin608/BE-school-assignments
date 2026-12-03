// MEDIUM · Bookings API · Tasks M1, M2, M3
import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app'
import { BookingSchema } from '../src/bookings'
import { time } from 'console'
import { date } from 'zod/v4/mini'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp()
})

const booking = {
  guestName: 'Walle',
  partySize: 4,
  date: '2026-12-24',
  time: '19:00',
  tableId: 4,
}
describe('M1 · POST /api/bookings', () => {
  it('creates a CONFIRMED booking', async () => {

    const res = await request(app).post('/api/bookings').send(booking)
    expect(res.status).toBe(201)
    expect(() => BookingSchema.parse(res.body)).not.toThrow()
    expect((res.body.id)).toBe(4)
    expect(res.body.status).toBe('CONFIRMED')
  })

  const booking = {
    guestName: 'Walle',
    partySize: 4,
    date: '2026-12-24',
    time: '19:00',
    tableId: 4,
  }
  it.each([[0, 400], [1, 201], [8, 201], [9, 400]])('partySize %s returns %s', async (partySize, expectedStatus) => {
    await request(app)
      .post('/api/bookings')
      .send({ ...booking, partySize })
      .expect(expectedStatus);
  })
})


it.each([[0, 400], [1, 201], [5, 201], [6, 400]])('tableId %s returns %s', async (tableId, expectedStatus) => {
  await request(app)
    .post('/api/bookings')
    .send({ ...booking, tableId })
    .expect(expectedStatus);
})


it('returns 400 for invalid time', async () => {
  const res = await request(app).post('/api/bookings').send({ ...booking, time: '18:00' })
  expect(res.status).toBe(400)
  expect(res.body.issues).toHaveProperty('time')
})

it.each([['2026-13-40'], ['24/12/2026']])('returns 400 for invalid date', async (date) => {
  const res = await request(app).post('/api/bookings').send({ ...booking, date })


  expect(res.status).toBe(400)
  expect(res.body.issues).toHaveProperty('date')
})


it('filters bookings by date', async () => {
  const res = await request(app).get('/api/bookings').query({ date: '2026-12-24', })

  expect(res.status).toBe(200)
  expect(res.body).toHaveLength(2)
})










describe('M2 · double bookings and cancelling', () => {
  it('rejects a double booking with 409', async () => {

    const res = await request(app).post('/api/bookings').send({ ...booking, tableId: 2 })

    expect(res.status).toBe(409)
    expect(res.body.error).toBe('That table is already booked at that time')
  })

  it('allows book the same table another time', async () => {
    const res = await request(app).post('/api/bookings').send({ ...booking, tableId: 2, time: '17:00' })

    expect(res.status).toBe(201)
  })


  it('cancelled can be booked again', async () => {
    const res = await request(app).post('/api/bookings').send({ ...booking, tableId: 5, time: '21:00' })

    expect(res.status).toBe(201)
  })

  it('Cancelled table, can be booked again', async () => {
    const res = await request(app).post('/api/bookings').send('/api/bokkings/1/cancel')
    const bookingRes = await request(app).post('/api/bookings').send({ ...booking, tableId: 1, time: '19:00' })

    expect(bookingRes.status).toBe(201)
  })

  it('Cancelling twice returns 409', async () => {
    const first = await request(app).post('/api/bookings/1/cancel')
    const second = await request(app).post('/api/bookings/1/cancel')

    expect(first.status).toBe(200)
    expect(second.status).toBe(409)

  })

  it('returns 404 for unknown booking', async () => {
    const res = await request(app).post('/api/bookings/999/cancel')
    expect(res.status).toBe(404)
  })



  describe('M3 · PATCH /api/bookings/:id', () => {
    it('changes only the fields that were sent', async () => {
      const res = await request(app).patch('/api/bookings/1').send({ partySize: 3 })
      expect(res.status).toBe(200)
      expect(res.body.partySize).toBe(3)


    })

    it('the changes is savedd', async () => {
      const res = await request(app).patch('/api/bookings/1').send({ partySize: 3 })
      expect(res.status).toBe(200)
      const getRes = await request(app).get('/api/bookings/1')
      expect(getRes.status).toBe(200)
      expect(getRes.body).toEqual({
        id: 1,
        guestName: 'Andersson',
        partySize: 3,
        date: '2026-12-24',
        time: '19:00',
        tableId: 2,
        status: 'CONFIRMED'
      })
    })
    it('returns 400 for invalid partysize', async () => {
      const res = await request(app).patch('/api/bookings/1').send({ partySize: 0 })
      expect(res.status).toBe(400)
      expect(res.body.issues).toHaveProperty('partySize')

    })
  })
  it('returns 404 for unknown booking', async () => {
    const res = await request(app).patch('/api/bookings/999').send({ partySize: 3 })
    expect(res.status).toBe(404)
  })

  it("returns 400 for empty body", async () => {
    const res = await request(app).patch('/api/bookings/1').send({})
    expect(res.status).toBe(400)
  })
  it('returns 400 for partySize 20', async () => {
    const res = await request(app).patch('/api/bookings/1').send({ partySize: 20 })
    expect(res.status).toBe(400)
    expect(res.body.issues).toHaveProperty('partySize')
  })
  it('does not change questName', async () => {
    const res = await request(app).patch('/api/bookings/1').send({ guestName: 'Walle' })
    const getRes = await request(app).get('/api/bookings/1')
    expect(getRes.status).toBe(200)
    expect(getRes.body.guestName).toBe('Andersson')
  })
  it('returns 409 for cancelled booking', async () => {
    await request(app).post('/api/bookings/3/cancel')
    const res = await request(app).patch('/api/bookings/3').send({ partySize: 3 })
    expect(res.status).toBe(409)
  })
  it('rejects moving to a not avalible table', async () => {
    const before = await request(app).get('/api/bookings/2')
    const res = await request(app).patch('/api/bookings/2').send({ tableId: 2, time: '19:00' })
    expect(res.status).toBe(409)
    const after = await request(app).get('/api/bookings/2')
    expect(after.status).toBe(200)
    expect(after.body.tableId).toBe(before.body.tableId)
})
})