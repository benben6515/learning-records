#!/bin/bash

PORT=3322

# curl -i http://localhost:$PORT/notes

# curl -i -X POST http://localhost:$PORT/notes \
#   -H "Content-Type:application/json" \
#   -d '{oops'

# curl -i -X POST http://localhost:$PORT/notes \
#   -H "Content-Type:application/json" \
#   -d '{"title":"buy coke"}'

# curl -i -X DELETE http://localhost:$PORT/notes/2

# curl -i -X PUT http://localhost:$PORT/notes/7 \
#   -H "Content-Type:application/json" \
#   -d '{"title":"buy book"}'

# curl -i -X POST http://localhost:$PORT/notes \
#   -H "content-type:application/json" \
#   -d '{"title":"a\"); DROP TABLE notes;--"}'

# ------ auth ------
SID=3f63b1a640de5c2b36ff286c1481ce47751a00471d5134d21ef7ea5586b566be

# curl -i -X POST http://localhost:$PORT/auth/register \
#   -H "content-type: application/json" \
#   -d '{"email":"admin@test.dev","password":"admin"}'

# curl -i -X POST http://localhost:$PORT/auth/login \
#   -H "content-type: application/json" \
#   -d '{"email":"admin@test.dev","password":"admin"}'

# curl -i -b "sid=$SID" http://localhost:$PORT/auth/me

# curl -i -b "sid=$SID" http://localhost:$PORT/notes

# curl -i -X POST http://localhost:$PORT/notes \
#   -b "sid=$SID" \
#   -H "Content-Type:application/json" \
#   -d '{"title":"buy coke"}'

# curl -s -i -X POST -b "sid=$SID" http://localhost:$PORT/exports
# curl -s -i -X GET -b "sid=$SID" http://localhost:$PORT/jobs/26

# ----- test -----
curl -s -i -X POST http://localhost:$PORT/auth/register \
  -H "content-type: application/json" \
  -d '{"email":"ghost2@example.dev","password":"ghost123"}'
