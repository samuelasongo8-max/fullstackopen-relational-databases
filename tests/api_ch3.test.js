const { describe, it, before, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert')
const axios = require('axios')
const { baseUrl, resetAndSeed } = require('./helper')

let testData
const currentYear = new Date().getFullYear()

before(async () => {
  testData = await resetAndSeed()
})

describe('Blogs API', () => {
  it('blogs are returned as json and initially empty', async () => {
    const response = await axios.get(`${baseUrl}/blogs`)
    assert.ok([200, 201].includes(response.status))
    assert.strictEqual(response.headers['content-type'], 'application/json; charset=utf-8')
    assert.strictEqual(Array.isArray(response.data), true)
    assert.strictEqual(response.data.length, 0)
  })

  it('a valid blog can be added with authentication', async () => {
    const newBlog = {
      title: 'Test Blog Post',
      author: 'Test Author',
      url: 'https://example.com/test-blog',
      year: currentYear
    }

    const response = await axios.post(`${baseUrl}/blogs`, newBlog, {
      headers: { Authorization: `Bearer ${testData.tokens[0]}` }
    })

    assert.ok([200, 201].includes(response.status))
    assert.strictEqual(response.data.title, newBlog.title)
    assert.strictEqual(response.data.author, newBlog.author)
    assert.strictEqual(response.data.url, newBlog.url)
    assert.strictEqual(response.data.likes, 0)
    assert.strictEqual(response.data.year, newBlog.year)
  })

  it('created blog appears in blogs list', async () => {
    const response = await axios.get(`${baseUrl}/blogs`)
    assert.strictEqual(response.data.length, 1)
    assert.strictEqual(response.data[0].title, 'Test Blog Post')
  })

  it('blog can be updated', async () => {
    const blogsResponse = await axios.get(`${baseUrl}/blogs`)
    const blogId = blogsResponse.data[0].id

    const response = await axios.put(`${baseUrl}/blogs/${blogId}`, {
      likes: 5
    })

    assert.ok([200, 201].includes(response.status))
    assert.strictEqual(response.data.likes, 5)
  })

  describe('Year validation', () => {
    let blogId
    let token

    beforeEach(async () => {
      token = testData.tokens[0]
      const response = await axios.post(`${baseUrl}/blogs`, {
        title: 'Year Test Blog',
        author: 'Test Author',
        url: 'https://example.com/year-test',
        year: 2020
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      blogId = response.data.id
    })

    afterEach(async () => {
      try {
        await axios.delete(`${baseUrl}/blogs/${blogId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      } catch (e) {
        // blog may already be deleted
      }
    })

    it('accepts a valid year of 1991', async () => {
      const response = await axios.post(`${baseUrl}/blogs`, {
        title: '1991 Blog',
        author: 'Author',
        url: 'https://example.com/1991',
        year: 1991
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      assert.ok([200, 201].includes(response.status))
      assert.strictEqual(response.data.year, 1991)
      await axios.delete(`${baseUrl}/blogs/${response.data.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
    })

    it('accepts a valid year equal to the current year', async () => {
      const response = await axios.post(`${baseUrl}/blogs`, {
        title: 'Current Year Blog',
        author: 'Author',
        url: 'https://example.com/current',
        year: currentYear
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      assert.ok([200, 201].includes(response.status))
      assert.strictEqual(response.data.year, currentYear)
      await axios.delete(`${baseUrl}/blogs/${response.data.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
    })

    it('rejects a year below 1991', async () => {
      try {
        await axios.post(`${baseUrl}/blogs`, {
          title: 'Old Blog',
          author: 'Author',
          url: 'https://example.com/old',
          year: 1990
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
        assert.fail('Expected 400 error')
      } catch (error) {
        assert.strictEqual(error.response.status, 400)
      }
    })

    it('rejects a year greater than the current year', async () => {
      try {
        await axios.post(`${baseUrl}/blogs`, {
          title: 'Future Blog',
          author: 'Author',
          url: 'https://example.com/future',
          year: currentYear + 1
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
        assert.fail('Expected 400 error')
      } catch (error) {
        assert.strictEqual(error.response.status, 400)
      }
    })

    it('rejects a decimal year', async () => {
      try {
        await axios.post(`${baseUrl}/blogs`, {
          title: 'Decimal Blog',
          author: 'Author',
          url: 'https://example.com/decimal',
          year: 2020.5
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
        assert.fail('Expected 400 error')
      } catch (error) {
        assert.strictEqual(error.response.status, 400)
      }
    })

    it('rejects a missing year', async () => {
      try {
        await axios.post(`${baseUrl}/blogs`, {
          title: 'No Year Blog',
          author: 'Author',
          url: 'https://example.com/no-year'
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
        assert.fail('Expected 400 error')
      } catch (error) {
        assert.strictEqual(error.response.status, 400)
      }
    })

    it('rejects a null year', async () => {
      try {
        await axios.post(`${baseUrl}/blogs`, {
          title: 'Null Year Blog',
          author: 'Author',
          url: 'https://example.com/null-year',
          year: null
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
        assert.fail('Expected 400 error')
      } catch (error) {
        assert.strictEqual(error.response.status, 400)
      }
    })

    it('rejects updating a blog with an invalid year', async () => {
      try {
        await axios.put(`${baseUrl}/blogs/${blogId}`, {
          year: 1900
        }, {
          headers: { Authorization: `Bearer ${token}` }
        })
        assert.fail('Expected 400 error')
      } catch (error) {
        assert.strictEqual(error.response.status, 400)
      }
    })

    it('accepts updating a blog with a valid year', async () => {
      const response = await axios.put(`${baseUrl}/blogs/${blogId}`, {
        year: 2023
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })
      assert.ok([200, 201].includes(response.status))
      assert.strictEqual(response.data.year, 2023)
    })
  })
})

describe('Users API', () => {
  it('all users are returned', async () => {
    const response = await axios.get(`${baseUrl}/users`)
    assert.ok([200, 201].includes(response.status))
    assert.strictEqual(Array.isArray(response.data), true)
    assert.strictEqual(response.data.length, 2)
  })

  it('users have correct properties', async () => {
    const response = await axios.get(`${baseUrl}/users`)
    const user = response.data[0]

    assert.ok(user.id)
    assert.ok(user.username)
    assert.ok(user.name)
    assert.strictEqual(Array.isArray(user.blogs), true)
  })
})

describe('Authors API', () => {
  it('returns author statistics', async () => {
    const response = await axios.get(`${baseUrl}/authors`)
    assert.ok([200, 201].includes(response.status))
    assert.strictEqual(Array.isArray(response.data), true)
  })

  it('author stats have correct structure', async () => {
    const response = await axios.get(`${baseUrl}/authors`)

    if (response.data.length > 0) {
      const author = response.data[0]
      assert.ok(author.author)
      assert.ok(!isNaN(Number(author.blogs)))
      assert.ok(!isNaN(Number(author.likes)))
      assert.ok(Number(author.blogs) >= 0)
      assert.ok(Number(author.likes) >= 0)
    }
  })
})