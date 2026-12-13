import 'dotenv/config'

const port = Number(process.env.PORT) || 5000

try {
  const [{ default: app }, { connectToDatabase }] = await Promise.all([
    import('./app.js'),
    import('./config/db.js'),
  ])
  await connectToDatabase()
  app.listen(port, () => {
    console.log(`JobTrack API listening on port ${port}.`)
  })
} catch (error) {
  console.error(`Unable to start JobTrack API: ${error.message}`)
  process.exitCode = 1
}
