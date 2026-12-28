"""West Liandao fishing village and the ridges across the bay, in metres.

East/north offsets from 119.43847 E, 34.77754 N (estimated breakwater landing).
Crests and slopes use reduced GLO-30 surface samples, N34 E119. Recent fill
and vegetation were interpreted from Sentinel-2 B08 and B04. The village
silhouette follows the supplied harbour photo. Individual buildings, heights
and roads are illustrative, not cadastral footprints or a navigation chart.

https://registry.opendata.aws/copernicus-dem/
https://jsnews.jschina.com.cn/zt2020/xiangc/xiangcun/202101/t20210106_2704869.shtml
"""
from bisect import bisect_right
from math import cos, hypot, radians, sin, tau
from random import Random

import bpy


_CREDIT = (
    "Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus "
    "Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union "
    "and ESA; all rights reserved. The organisations in charge of the Copernicus programme "
    "by law or by delegation do not incur any liability for any use of the Copernicus "
    "WorldDEM-30. Contains modified Copernicus Sentinel data (2026), tile 50SQD."
)

# Each record is (north, first east, successive elevations in metres). The rows
# omit leading and trailing water. Denser stations cover the two inhabited knolls.
_EAST = (*range(-75, 651, 25), *range(700, 1351, 50), *range(1425, 5851, 75))
_ISLAND = (
    (  125,  -75, ""),
    (  100,  -75, ""),
    (   75,  300, "1 5 6 7 6 4"),
    (   50,    0, "1 1 1 0 0 0 0 0 0 0 0 1 5 13 17 17 15 9"),
    (   25,  -25, "2 5 6 3 0 0 0 0 0 0 0 1 5 11 18 23 23 19 11"),
    (    0,  -50, "1 4 7 7 6 2 0 0 0 0 0 2 8 12 17 20 22 20 16 9"),
    (  -25,  -75, "1 3 4 5 6 5 4 2 0 1 4 8 11 15 17 19 19 18 16 14 9"),
    (  -50,  -75, "3 4 4 4 5 5 5 4 3 4 10 15 18 19 19 18 17 15 14 13 8"),
    (  -75,  -75, "3 2 3 4 4 4 4 5 6 8 14 20 22 21 19 17 15 13 11 10 5"),
    ( -100,  -75, "2 1 1 3 3 4 4 5 5 8 14 20 23 21 18 15 13 10 7 5 2 1 1 1 1 1 1"),
    ( -125,    0, "1 2 3 3 4 4 7 12 17 21 19 16 14 12 9 6 5 4 5 7 9 7 7 5"),
    ( -150,   50, "1 1 2 3 5 8 12 14 13 11 9 9 7 4 4 5 7 10 12 14 15 12 5 1"),
    ( -175,  125, "1 3 5 7 8 8 7 6 6 5 5 5 5 8 10 13 15 18 17 13 9 4 0 0 0 0 0 2 5 1"),
    ( -200,  150, "1 3 4 4 4 4 4 4 4 5 5 6 7 10 11 14 18 19 20 17 12 2 0 0 0 0 5 10 4"),
    ( -225,  150, "1 3 3 2 3 3 3 3 3 4 5 6 6 8 9 13 16 19 22 23 21 7 1 0 0 0 10 14 7"),
    ( -250,  175, "2 4 3 3 2 3 3 3 3 4 4 5 7 9 13 16 16 23 27 26 17 7 0 0 2 14 16 4"),
    ( -275,  200, "2 2 1 1 3 4 3 3 4 5 9 11 12 12 14 16 24 28 30 23 13 6 0 8 16 15 2"),
    ( -300,  225, "1 0 1 3 3 3 4 4 5 9 10 11 13 14 17 23 29 31 28 19 14 6 15 18 13 1"),
    ( -325,  300, "2 3 4 4 4 5 8 8 11 13 15 18 22 29 31 33 25 23 17 22 20 13 6 3"),
    ( -350,  300, "1 2 4 4 5 5 6 9 11 13 15 17 21 26 31 37 32 30 28 28 23 17 15 10 1"),
    ( -375,  325, "1 2 3 4 4 5 11 11 13 11 13 17 23 30 43 41 38 35 32 26 21 21 18 3"),
    ( -400,  350, "1 3 4 5 5 8 8 8 10 12 17 22 29 47 54 51 44 37 28 24 24 24 8"),
    ( -450,  325, "1 1 2 3 5 5 5 7 5 8 10 15 21 25 49 71 73 62 50 40 33 31 31 15"),
    ( -500,  350, "1 3 3 3 4 7 11 12 16 12 14 17 24 47 72 90 83 66 55 45 40 30 9"),
    ( -550,  400, "2 3 4 4 7 9 11 11 12 13 20 43 66 91 98 82 69 60 55 38 6"),
    ( -600,  375, "1 3 4 4 2 1 3 5 9 10 15 27 47 69 96 110 102 87 75 58 31 3"),
    ( -650,  350, "1 3 3 5 5 5 4 4 7 11 17 26 32 48 70 96 117 115 103 82 47 21"),
    ( -700,  300, "1 3 5 4 4 4 5 8 8 12 15 20 30 40 47 60 79 107 131 127 100 70 42 19"),
    ( -750,  300, "1 5 6 5 4 5 8 12 11 11 16 28 38 48 59 80 102 123 149 127 95 66 41 16"),
    ( -800,  300, "1 4 6 4 5 7 8 9 13 20 30 42 53 64 78 107 130 150 161 128 95 65 40 17"),
    ( -850,  275, "1 3 4 5 5 7 12 18 27 38 47 55 63 73 85 97 118 131 138 138 128 99 67 44 30 19 2"),
    ( -900,  275, "1 3 4 5 8 16 30 45 57 68 74 76 79 83 89 94 99 102 105 108 117 97 71 45 39 33 18"),
    ( -950,  225, "1 4 6 6 6 9 16 27 39 47 54 56 54 51 53 56 59 62 65 67 71 75 87 88 62 43 46 39 20 1"),
    (-1000,  175, "1 2 5 6 5 8 9 11 15 18 20 23 25 28 30 30 31 32 35 37 37 37 40 41 48 55 45 45 44 41 21 5"),
    (-1050,  -75, "3 3 3 4 5 4 4 4 4 4 4 4 4 4 6 8 9 8 6 4 6 10 12 9 10 11 13 15 18 19 15 24 28 35 40 45 45 43 46 40 23 10 2"),
    (-1100,  250, "1 3 5 6 6 6 5 3 4 5 6 5 5 6 7 10 12 10 11 17 34 42 50 43 44 48 42 27 15 6 1"),
    (-1150,  325, "1 5 5 5 5 5 5 5 4 2 3 5 5 7 7 10 24 43 42 47 42 46 54 50 33 16 7 5"),
    (-1200,  350, "2 6 8 8 7 4 5 4 5 5 5 5 6 10 14 34 48 41 44 48 55 53 52 36 19 12 12 4"),
    (-1250,  375, "1 3 5 5 5 6 6 6 6 6 6 5 12 13 35 50 44 44 54 54 52 49 32 19 22 29 15 6 10 18 18 10 0 0 0 0 0 0 0 0 0 1"),
    (-1300,  425, "1 3 4 4 4 4 4 5 6 6 17 25 41 51 51 50 49 47 42 37 21 21 25 37 30 27 43 46 47 37 15 0 0 0 0 0 0 10 2 15 17 5 9 15 18 11 3 4"),
    (-1350,  500, "1 4 5 4 4 5 8 25 40 35 30 32 31 28 24 23 19 20 17 18 28 41 51 72 79 79 55 38 20 5 0 0 12 15 25 29 28 43 30 39 46 52 40 23 2"),
    (-1400,  575, "3 4 5 8 20 28 20 10 8 11 13 10 11 14 17 16 14 21 37 57 96 110 109 73 64 46 30 16 9 23 36 45 52 47 61 51 61 73 75 54 14"),
    (-1450,  625, "1 4 6 7 5 4 4 5 5 5 8 14 11 12 8 13 30 63 98 113 122 101 92 65 50 51 37 41 43 65 70 66 74 69 78 92 87 56 7"),
    (-1500,  700, "2 4 4 4 5 4 4 5 5 5 6 6 4 8 35 58 81 97 123 127 114 85 75 75 68 57 57 82 81 80 85 87 94 104 84 50 6"),
    (-1550,  900, "2 5 6 5 4 4 5 3 3 7 36 39 58 83 110 127 130 104 100 101 92 80 70 96 100 98 101 110 111 108 69 39 5"),
    (-1625,  950, "3 0 1 2 3 5 5 4 5 14 18 35 61 80 99 111 129 140 140 129 108 95 123 131 133 139 148 130 96 63 32 7 0 0 0 0 2 0 1 5 5"),
    (-1700, 1250, "2 5 5 4 6 17 33 55 69 92 122 143 153 156 140 131 146 167 175 187 175 128 92 63 38 23 22 20 23 20 27 23 34 38 37 24 3"),
    (-1775, 1350, "3 4 4 4 10 32 48 67 95 125 144 160 171 164 176 209 227 217 173 127 95 67 55 47 49 51 47 39 43 47 67 74 55 35 26 22 7 3"),
    (-1850, 1350, "1 3 3 4 3 8 19 39 70 95 128 158 180 199 210 240 243 205 164 130 101 93 88 95 92 85 71 52 62 71 99 94 65 52 45 38 33 34 32 21 6"),
    (-1925, 1425, "4 4 4 3 3 7 20 42 72 112 160 184 212 250 258 234 196 161 132 129 129 131 133 133 119 85 76 87 97 120 109 76 73 65 61 59 66 70 65 54 38 19 7 9 11"),
    (-2000, 1200, "4 3 2 0 2 3 4 3 4 4 11 35 63 96 143 188 214 245 236 227 203 177 155 154 165 166 156 155 124 112 104 121 123 146 132 109 102 83 87 89 101 117 116 99 81 64 52 53 55 22 7"),
    (-2075, 1150, "3 3 3 0 0 3 0 3 3 3 4 7 29 53 85 129 175 217 237 224 209 193 189 183 173 183 182 176 163 149 143 137 152 165 187 176 166 135 128 133 138 149 168 166 156 134 110 98 103 83 53 43 25 1"),
    (-2150, 1150, "4 4 3 0 0 1 0 0 4 4 3 5 24 43 76 117 169 212 231 227 202 177 178 192 194 196 193 191 184 180 188 192 203 216 234 230 213 189 183 193 187 167 154 143 133 129 134 136 130 107 81 56 47 37 16"),
    (-2225, 1200, "1 1 0 0 0 0 0 2 3 3 3 15 37 67 109 159 192 213 217 193 170 164 182 202 210 208 203 210 225 240 248 262 269 294 283 262 249 247 231 186 141 113 94 89 90 100 105 111 107 88 77 71 66 56 33"),
    (-2300, 1725, "3 3 4 5 27 60 105 137 159 193 199 178 160 163 187 215 224 212 199 213 241 265 274 287 324 349 333 311 291 286 249 197 143 105 73 53 51 59 60 70 78 90 97 82 90 94 59 10"),
    (-2375, 1800, "3 4 5 16 44 76 108 144 171 179 162 143 169 195 220 231 206 193 208 224 238 246 278 321 338 328 322 305 295 262 210 167 121 84 52 31 24 23 27 42 62 66 66 74 112 82 28"),
    (-2450, 1650, "2 4 3 4 4 7 26 56 98 129 143 159 150 127 152 174 201 213 195 185 190 197 209 231 261 299 302 299 299 286 285 250 225 188 139 95 62 30 11 4 1 7 21 24 24 45 71 73 35"),
    (-2525, 1725, "1 3 4 6 9 15 49 86 104 131 149 131 102 122 143 171 178 177 166 168 182 197 219 246 274 271 277 272 265 248 217 192 171 150 111 70 38 11 0 0 0 0 0 0 12 42 45 14"),
    (-2600, 1800, "1 3 3 6 9 36 68 103 119 128 105 71 88 109 137 139 143 137 150 167 179 199 234 253 255 264 248 240 211 177 151 127 116 100 71 43 21 0 0 0 0 0 0 0 11 15 2 0 0 0 1"),
    (-2675, 1950, "4 4 6 26 69 82 87 95 81 45 53 74 90 96 108 110 123 135 155 180 207 221 229 243 236 217 179 139 108 85 72 61 48 37 20"),
    (-2750, 2100, "1 13 53 66 54 59 57 24 25 35 52 66 77 82 90 113 134 160 183 187 205 205 208 215 172 117 77 54 41 32 27 19"),
    (-2825, 1950, "1 2 5 7 40 51 34 35 40 12 5 10 28 40 48 52 65 87 108 134 147 152 167 162 178 196 159 103 61 37 24 10 3"),
    (-2900, 2025, "1 4 5 20 47 41 17 22 3 2 3 7 15 15 25 46 58 84 97 107 121 121 121 147 161 133 90 48 27 2"),
    (-2975, 2175, "2 5 24 28 6 1 0 0 0 0 0 0 4 21 33 47 57 65 77 72 88 110 119 108 63 23 1"),
    (-3050, 2325, "3 2 1 0 0 0 0 0 0 0 0 1 1 7 16 28 31 41 54 66 77 89 51 3"),
    (-3125, 3375, "4 5 9 14 20 31 47 51 47"),
    (-3200, 3375, "2 5 4 4 7 3 16 11 6"),
    (-3275,  -75, ""),
)

_MAIN_EAST = tuple(range(-7900, 7301, 190))
_MAINLAND = (
    (-1150, -1440, "1 0 5 5 5 6"),
    (-1350, -7900, "89 28 2 0 3 37 8 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 3 2 2 2 2 2 2 3 2 2 2 2 2 5 5 6 7"),
    (-1550, -7900, "106 90 46 45 77 78 35 14 0 4 2 3 3 1 1 1 1 1 1 1 1 1 1 3 2 2 2 4 2 2 2 3 2 2 2 2 6 6 6 6"),
    (-1750, -7900, "68 54 43 32 22 24 4 0 0 0 0 0 3 2 2 1 1 0 1 1 1 1 1 2 2 2 2 4 6 3 2 2 2 2 2 2 6 8 7 6"),
    (-1950, -7900, "55 27 41 49 41 16 6 0 0 0 0 0 0 0 0 0 0 0 0 1 1 1 2 3 2 2 4 2 2 6 2 2 2 2 2 3 6 8 8 6"),
    (-2150, -7900, "78 46 18 23 23 18 16 3 0 0 0 0 0 0 0 0 0 0 0 0 1 3 3 3 2 3 1 1 1"),
    (-2350, -7900, "110 65 26 19 16 11 13 24 10"),
    (-2550, -7900, "183 102 52 32 17 7 3 8 2 4"),
    (-2750, -7900, "123 120 99 41 14 21 14 9 7 7"),
    (-2950, -7900, "107 117 110 69 62 29 14 8 8 9 1 5 5 8 2"),
    (-3150, -7900, "49 38 67 71 59 46 18 5 2 7 4 5 4 4 6 12 8 4 6 0 0 0 6 5 6 7"),
    (-3350, -7900, "24 23 32 34 33 24 25 2 7 5 4 4 11 13 11 10 6 5 6 5 0 0 9 5 6 6 5 8 3 0 0 0 7 4 0 0 0 0 0 1 8 5 3 4 5 5 4"),
    (-3550, -7900, "12 17 13 11 11 9 7 6 6 10 6 5 6 6 6 6 6 8 5 9 0 3 6 7 7 7 6 5 2 2 0 0 6 0 0 0 0 0 0 0 4 4 5 4 5 0 1"),
    (-3750, -7900, "8 8 8 7 9 8 10 8 17 15 10 14 6 6 7 9 6 6 7 5 4 5 11 5 7 6 6 10 7 4 6 5 6 6 6 6 6 5 5 5 7 6 5 6 6"),
    (-3950, -7900, "10 7 9 11 15 9 11 12 19 13 22 17 13 11 7 6 7 6 6 11 6 7 5 6 5 6 6 6 9 5 6 4 7 12 10 4 7 6 4 5 7 5 6 5 0 0 10"),
    (-4150, -7900, "9 9 9 10 7 10 13 18 27 22 26 26 28 23 12 8 12 10 6 10 15 13 4 8 7 8 6 7 9 7 11 17 10 5 6 6 15 9 9 9 5 7 5 4 1 4 8 0 0 0 0 4 4 4"),
    (-4350, -7900, "9 9 13 16 14 12 12 24 31 28 34 32 94 86 40 19 23 16 17 27 38 30 20 10 8 3 6 8 9 11 15 15 21 30 36 22 22 31 39 28 9 8 8 6 5 5 0 5 6 0 5 3 4 3 2"),
    (-4550, -7900, "13 12 13 19 27 27 34 42 44 41 41 44 109 190 114 66 39 62 55 55 62 51 31 23 23 18 23 27 25 24 38 46 48 53 111 89 64 47 67 53 36 27 21 9 7 7 6 7 0 9 4 0 0 0 0 0 0 0 7"),
    (-4750, -7900, "12 23 36 39 53 52 66 76 68 58 56 59 93 169 195 147 124 176 182 123 82 76 76 40 38 41 44 48 42 49 58 63 72 109 140 223 173 88 94 88 83 79 61 56 71 75 21 6 9 7 0 2 0 0 0 0 0 3 7 11 8 4"),
    (-4950, -7900, "22 36 51 82 98 120 120 109 97 81 78 74 83 113 150 171 142 169 108 93 111 137 95 58 60 71 60 70 79 144 93 93 97 112 170 250 182 140 141 205 226 182 145 163 166 145 103 79 20 11 7 8 1 0 0 0 0 5 9 6 9 7 5 7 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2"),
    (-5150, -7900, "20 42 69 125 211 231 194 176 159 122 99 90 101 112 154 181 195 160 152 155 139 160 107 92 84 94 82 95 122 194 135 157 182 158 150 234 286 230 195 242 356 323 316 287 187 116 76 54 35 25 8 6 3 6 6 0 0 8 9 6 9 5 4 4 5 5 4 0 0 0 0 0 0 0 0 0 0 0 3 0 2"),
    (-5350, -7900, "23 51 114 194 255 288 312 267 193 142 143 121 122 132 153 194 221 219 213 202 181 227 192 163 131 128 147 140 144 226 218 175 251 196 194 215 316 360 240 274 419 434 340 243 167 141 98 72 58 70 34 24 38 38 5 4 5 5 6 10 10 4 4 4 4 4 4 4 4 1 0 0 0 0 0 0 1"),
    (-5550, -7900, "29 66 144 181 195 231 272 312 245 198 188 156 149 196 173 201 269 257 289 262 212 320 303 223 180 186 260 213 168 224 324 254 313 242 273 287 317 404 356 429 462 442 348 307 248 184 148 119 119 87 61 65 79 113 54 99 69 72 42 4 4 6 4 4 4 4 4 4 4 4 4 4 4"),
    (-5750, -7900, "37 51 84 121 149 195 268 340 323 273 248 209 189 221 206 228 253 305 402 338 277 353 334 258 250 246 341 257 244 258 374 344 380 318 383 372 458 476 493 528 570 514 452 402 342 311 263 247 161 117 121 139 188 186 159 182 168 160 128 43 5 4 5 4 4 4 4 4 4 4 4 4 4"),
    (-5950, -7900, "37 68 106 157 266 284 340 356 388 395 342 312 277 230 268 290 286 334 455 463 357 413 379 302 324 356 330 267 354 356 435 448 507 452 502 520 515 514 554 590 564 531 488 438 414 387 370 315 271 231 240 282 272 256 242 187 130 105 82 20 1 1 2 4 4 4 4 4 4 4 4 4 5"),
    (-6150, -7900, "74 139 157 212 294 301 291 286 350 338 343 361 356 314 303 356 429 412 514 551 460 527 474 444 440 424 331 348 415 525 569 540 501 499 497 505 461 482 532 536 562 499 433 381 348 335 317 283 279 256 257 260 245 213 162 155 105 66 34 2 1 1 1 1 1 1 1 2 3 3 3 2 4 2 2 2 2"),
    (-6350, -7900, "79 127 223 290 286 235 215 253 330 325 296 391 443 444 420 444 457 485 537 560 535 539 535 503 473 444 425 474 476 489 502 455 431 426 454 454 420 477 473 474 518 519 453 393 343 304 274 270 232 219 188 185 177 151 123 88 70 53 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1"),
    (-6550, -7900, "34 91 188 195 197 137 156 197 248 254 284 347 388 418 423 447 515 520 510 504 511 488 491 465 443 464 486 496 523 458 390 402 382 378 417 391 368 413 440 423 467 471 472 470 420 369 323 327 295 252 231 232 217 171 170 104 39 18 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1"),
    (-6750, -7900, "14 53 127 117 120 86 137 113 162 243 255 285 385 418 448 446 484 522 534 458 441 489 461 406 389 415 441 441 436 424 387 312 297 326 354 361 318 353 374 385 451 433 458 494 443 394 362 339 288 290 298 295 287 234 179 116 59 22 6 1 1 1 1 1 1 1 1 1 1 1 1 1 1"),
)


def _mix(a, b, t):
    return a + (b - a) * t


def _clamp(t):
    return min(1., max(0., t))


def _blend(a, b, t):
    return tuple(_mix(i, j, _clamp(t)) for i, j in zip(a, b))


def _shade(color, gain):
    return tuple(min(1., c * gain) for c in color)


class _Batch:
    """One material per mesh. Point colors preserve variation after batching."""

    def __init__(self, name, roughness=.88, smooth=False):
        self.name = 'Liandao | ' + name
        self.roughness = roughness
        self.smooth = smooth
        self.points = []
        self.faces = []
        self.colors = []

    def vertex(self, xyz, color):
        self.points.append(xyz)
        self.colors.extend((*color, 1.))
        return len(self.points) - 1

    def polygon(self, color, *points):
        self.faces.append(tuple(self.vertex(p, color) for p in points))

    def trim_seabed(self):
        # No disconnected vertices under open water or on the far side of the bay.
        used = sorted({index for face in self.faces for index in face})
        mapping = {old: new for new, old in enumerate(used)}
        self.points = [self.points[i] for i in mapping]
        self.colors = [v for i in mapping for v in self.colors[4*i:4*i+4]]
        self.faces = [tuple(mapping[i] for i in face) for face in self.faces]

    def link(self, collection, origin, angle):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        if self.smooth:
            mesh.polygons.foreach_set('use_smooth', [True] * len(self.faces))
        colors = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
        colors.data.foreach_set('color', self.colors)
        mesh.update()
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
        shader.inputs['Roughness'].default_value = mat.roughness = self.roughness
        tint = nodes.new('ShaderNodeVertexColor')
        tint.layer_name = colors.name
        tint.location = (shader.location.x - 250, shader.location.y)
        mat.node_tree.links.new(tint.outputs['Color'], shader.inputs['Base Color'])
        mat.diffuse_color = tuple(self.colors[:4])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        obj.location = (*origin, 0.)
        obj.rotation_euler.z = angle
        obj['space_export'] = True
        collection.objects.link(obj)


def _interval(coords, value):
    i = max(0, min(len(coords) - 2, bisect_right(coords, value) - 1))
    return i, _clamp((value - coords[i]) / (coords[i + 1] - coords[i]))


def _profile(samples, value):
    for (a, u), (b, v) in zip(samples, samples[1:]):
        if value <= b:
            return _mix(u, v, _clamp((value - a) / (b - a)))
    return samples[-1][1]


# Northing to easting along the working quay, then easting to northing around
# the exposed rocks. The western apron was reclaimed after the DSM was flown.
_QUAY = (
    (-1050, 152), (-970, 170), (-810, 225), (-650, 260), (-525, 252),
    (-410, 226), (-315, 190), (-233, 139), (-173, 91), (-124, 44),
    (-87, 13), (-48, -37), (22, -27), (65, 15),
)
_CAPE = (
    (-75, 6), (-28, 17), (15, 53), (70, 46), (111, -7), (153, -32),
    (190, -18), (253, 18), (310, 51), (361, 84), (400, 71), (454, 62),
    (461, -27), (476, -81), (529, -126), (602, -138), (660, -174),
)


def _slope(east, north):
    """Continuous terrain height at a house or landscape vertex."""
    i, u = _interval(_EAST, east)
    j, v = _interval(_NORTH, north)
    a = _mix(_HEIGHTS[j][i], _HEIGHTS[j][i + 1], u)
    b = _mix(_HEIGHTS[j + 1][i], _HEIGHTS[j + 1][i + 1], u)
    z = _mix(a, b, v)
    if north >= -1020 and east <= 660:
        setback = min(east - _profile(_QUAY, north), _profile(_CAPE, east) - north)
        if setback < 0:
            return -4.
        # Keep the apron slightly below the 4.30 m deck and its verge.
        if east < 155 or (north < -175 and east < 370):
            return 4.16
        # GLO-30 includes rooftops on both low knolls. Remove part of that
        # surface return before placing buildings, especially on the west face.
        if east < 470 and north > -190:
            z -= _clamp((z-7) / 14) * (1.5 + 2.9 * _clamp((-north-15) / 60))
        z = max(4.15, z)
    if z < .6:
        return -4.
    wave = sin(.065 * east + sin(.031 * north)) + .6 * sin(.127 * north - .17 * east)
    return z + min(1., max(0., (z - 5) * .11)) * wave * min(2.5, z * .034)


def _expand(east, rows):
    result = []
    for _, start, values in reversed(rows):
        row = [0] * len(east)
        left = east.index(start)
        data = [int(x) for x in values.split()]
        row[left:left + len(data)] = data
        result.append(row)
    return [y for y, _, _ in reversed(rows)], result


_NORTH, _HEIGHTS = _expand(_EAST, _ISLAND)


def _refine(values):
    return [x for a, b in zip(values, values[1:]) for x in (a, (a + b) * .5)] + [values[-1]]


def _land_color(e, n, z, distant, rng):
    if distant:
        return _blend((.19, .216, .228), (.092, .143, .17), (z + rng.uniform(-50, 50)) / 160)
    if z < 2.:
        return (.068, .057, .05)
    # Low apron, weathered sea cliffs, terraced gardens, then patchy forest.
    if z < 5 and e < 410 and n > -1040:
        return _shade((.263, .247, .223), rng.uniform(.77, 1.06))
    scar = sin(.014 * e + .023 * n + sin(.035 * n)) + .62 * sin(.036 * e - .012 * n)
    grove = _blend((.034, .054, .027), (.106, .135, .061), .49 + .28 * sin(.074 * e + .05 * n))
    earth = (.22, .163, .108) if z > 15 else (.152, .123, .103)
    bare = max((scar - .62) * .94, .84 - z * .056)
    if n > -193 and e < 473:
        bare = max(bare, .29)
    return _shade(_blend(grove, earth, bare), rng.uniform(.71, 1.16))


def _terrain(batch, rng, mainland=False):
    if mainland:
        east = _MAIN_EAST
        north, heights = _expand(east, _MAINLAND)
    else:
        east, north = _refine(_EAST), _refine(_NORTH)
    previous = []
    for j, y in enumerate(north):
        row = []
        for i, x in enumerate(east):
            # Break up the grid without displacing the harbour mouth or crest.
            radius = 18 if mainland else (1.4 if x < 655 and y > -405 else 4.2)
            e, n = x + rng.uniform(-radius, radius), y + rng.uniform(-radius, radius)
            z = (heights[j][i] or -7.) if mainland else _slope(e, n)
            color = _land_color(e, n, z, mainland, rng)
            row.append(batch.vertex((e, n, z), color))
            if i and j:
                a, b, c, d = previous[i-1], previous[i], row[i], row[i-1]
                za, zb, zc, zd = (batch.points[k][2] for k in (a, b, c, d))
                if max(za, zb, zc, zd) > 0:
                    if abs(za - zc) < abs(zb - zd):
                        batch.faces.extend(((a, b, c), (a, c, d)))
                    else:
                        batch.faces.extend(((a, b, d), (b, c, d)))
        previous = row
    batch.trim_seabed()


def _shore(batch):
    stone = (.127, .115, .105)
    apron = (.32, .299, .263)
    tar = (.126, .128, .129)
    # Cross section from the water towards the yards. The edge overlaps the
    # last few metres of the pier, and its return runs behind the sheds.
    section = ((-5, -3), (0, .8), (0, 4.25), (2, 4.25), (2, 4.21),
               (11, 4.21), (11, 4.24), (28, 4.24), (30, 3.2))
    tones = ((.06, .058, .056), stone, apron, stone, tar, stone, apron, stone)
    layers = []
    for n, e in _QUAY[1:-1]:
        layers.append([(e + d, n, h) for d, h in section])
    for u, v in zip(layers, layers[1:]):
        for i, rgb in enumerate(tones):
            batch.polygon(rgb, u[i], u[i+1], v[i+1], v[i])
    route = ((-11, -.9), (25, 2), (54, 3), (72, 0), (93, -10), (120, -28))
    for (x, y), (u, v) in zip(route, route[1:]):
        batch.polygon(tar, (x, y-4.5, 4.27), (u, v-4.5, 4.27), (u, v+4.5, 4.27), (x, y+4.5, 4.27))
    # The separate causeway lies over a kilometre to the south of the harbour.
    dyke = ((-6650, -1570), (-4200, -1398), (-250, -1070), (250, -1050))
    for a, b in zip(dyke, dyke[1:]):
        for (s, h), (t, k), color in (
            ((-23, -2), (-14, 5.2), stone),
            ((-14, 5.2), (14, 5.2), tar),
            ((14, 5.2), (23, -2), stone),
        ):
            batch.polygon(color, (a[0], a[1]+s, h), (b[0], b[1]+s, h),
                          (b[0], b[1]+t, k), (a[0], a[1]+t, k))


_WHITEWASH = ((.82, .805, .745), (.731, .716, .672), (.584, .622, .612),
              (.611, .49, .388), (.747, .703, .607), (.811, .815, .81))
_ROOFS = ((.326, .081, .037), (.394, .114, .05), (.225, .056, .033),
          (.27, .114, .067), (.14, .129, .122), (.123, .153, .174))
_GLASS = ((.017, .03, .042), (.047, .077, .103), (.08, .11, .127))


def _house(groups, rng, e, n, axis, width, depth, floors, shed=False):
    plaster, tiles, panes = groups
    ux, uy = axis
    a, b = width * .5, depth * .5
    ground = _slope(e, n)
    story = rng.uniform(4.1, 4.9) if shed else rng.uniform(3., 3.45)
    top = ground + floors * story
    front = rng.choice(_WHITEWASH)
    roof = rng.choice(_ROOFS[:4] if shed else _ROOFS)
    flat = not shed and rng.random() < .19

    def p(x, y, z):
        return (e + ux*x - uy*y, n + uy*x + ux*y, z)

    def ring(a, b, z):
        return (p(-a, -b, z), p(a, -b, z), p(a, b, z), p(-a, b, z))

    def join(group, color, low, high):
        for i in range(4):
            group.polygon(color, low[i-1], low[i], high[i], high[i-1])

    # Foundations step with the slope. Each terrace sits on the same surface
    # as the surrounding garden, with its uphill edge embedded in the grade.
    lower = ring(a, b, max(.4, ground - 4.6))
    first = ring(a, b, ground + .34)
    join(plaster, (.166, .155, .14), lower, first)
    join(plaster, front, first, ring(a, b, top))
    eave = ring(a+.32, b+.32, top+.18)
    join(tiles, _shade(roof, .6), ring(a+.32, b+.32, top-.07), eave)
    if flat:
        tiles.polygon((.32, .321, .31), *eave)
        if rng.random() < .6:
            low = ring(1.5, 1.2, top+.16)
            high = ring(1.5, 1.2, top+1.75)
            join(plaster, front, low, high)
            tiles.polygon(roof, *high)
    else:
        ridge = top + rng.uniform(.30, .53) * b
        hip = 0 if shed or rng.random() < .55 else min(.6 * a, .72 * b)
        left, right = p(-a+hip, 0, ridge), p(a-hip, 0, ridge)
        tiles.polygon(roof, eave[0], eave[1], right, left)
        tiles.polygon(_shade(roof, .89), eave[2], eave[3], left, right)
        end = roof if hip else front
        tiles.polygon(end, eave[1], eave[2], right)
        tiles.polygon(end, eave[3], eave[0], left)

    bays = max(2, round(width / (5.3 if shed else 3.45)))
    for floor in range(floors):
        z = ground + floor * story
        for col in range(bays):
            x = width * ((col + .5) / bays - .5)
            opening = shed or (floor == 0 and col == 0)
            w = 1.67 if shed else (.69 if opening else rng.uniform(.75, 1.13))
            z0, z1 = z + (.15 if opening else .89), z + story - .68
            panes.polygon(rng.choice(_GLASS), p(x-w, -b-.04, z0), p(x+w, -b-.04, z0),
                          p(x+w, -b-.04, z1), p(x-w, -b-.04, z1))
        if not shed:
            for s in (-1, 1):
                panes.polygon(rng.choice(_GLASS), p(s*(a+.04), -s*1.24, z+.91),
                              p(s*(a+.04), s*1.24, z+.91), p(s*(a+.04), s*1.24, z+2.28),
                              p(s*(a+.04), -s*1.24, z+2.28))
            if floor > 0 and rng.random() < .38:
                plaster.polygon(front, p(-a, -b-1, z), p(a, -b-1, z), p(a, -b, z), p(-a, -b, z))
                plaster.polygon(front, p(-a, -b-1, z), p(a, -b-1, z),
                                p(a, -b-1, z+.64), p(-a, -b-1, z+.64))


def _settlement(groups, rng):
    # Lots are distributed along short lanes following the two knolls. The
    # warehouses stay below the houses when seen looking inland from the tower.
    occupied = []
    rows = (
        # first and last lot centres, lot count, working sheds
        ((26, 23), (70, 21), 3, True),
        ((31, -48), (116, -40), 5, True),
        ((65, -80), (144, -77), 5, True),
        ((98, -120), (153, -114), 4, True),
        ((208, -203), (209, -242), 3, True),
        ((238, -273), (272, -331), 4, True),
        ((188, -51), (189, -114), 5, False),
        ((204, -42), (210, -130), 7, False),
        ((228, -29), (222, -144), 9, False),
        ((247, -30), (239, -156), 10, False),
        ((264, -23), (257, -143), 9, False),
        ((278, -25), (275, -154), 10, False),
        ((294, -8), (294, -128), 9, False),
        ((313, 4), (310, -147), 12, False),
        ((329, 14), (330, -132), 10, False),
        ((344, 25), (353, -147), 13, False),
        ((365, 18), (370, -115), 10, False),
        ((384, 28), (386, -83), 9, False),
        ((401, 22), (398, -103), 10, False),
        ((423, 21), (411, -77), 8, False),
        ((301, -174), (425, -141), 10, False),
        ((326, -194), (437, -157), 9, False),
        ((341, -218), (460, -171), 10, False),
        ((374, -241), (487, -188), 9, False),
        ((403, -264), (500, -211), 8, False),
        ((442, -303), (441, -441), 11, False),
        ((482, -263), (477, -386), 10, False),
        ((445, -482), (439, -555), 6, False),
        ((302, 30), (397, 47), 7, False),
    )
    for (x0, y0), (x1, y1), count, shed in rows:
        length = hypot(x1-x0, y1-y0)
        dx, dy = (x1-x0) / length, (y1-y0) / length
        for j in range(count):
            t = j / (count-1)
            e = _mix(x0, x1, t) + rng.uniform(-1.9, 1.9)
            n = _mix(y0, y1, t) + rng.uniform(-1.45, 1.45)
            if not shed and (rng.random() < .12 or _slope(e, n) < 4.1):
                continue
            width = length / (count-1) * rng.uniform(.65, .88)
            depth = rng.uniform(9., 12.) if shed else rng.uniform(7., 10.5)
            r = .48 * hypot(width, depth)
            if any(hypot(e-x, n-y) < r+radius for x, y, radius in occupied):
                continue
            angle = rng.uniform(-.11, .11)
            axis = (dx*cos(angle) - dy*sin(angle), dy*cos(angle) + dx*sin(angle))
            stories = 1 if shed else rng.choice((1, 2, 2, 2, 3, 3))
            _house(groups, rng, e, n, axis, width, depth, stories, shed)
            occupied.append((e, n, r))
    return occupied

def _outcrop(batch, rng, e, n, z, radius, height, tint, *, embed=0.):
    # An irregular skirt, shoulder and crown. Shared colors darken the base.
    theta = rng.uniform(0., tau)
    aspect = rng.uniform(.54, 1.)
    rings = []
    for r, h, gain in ((1., -.24, .47), (.77, .61, .88)):
        ring = []
        for j in range(5):
            a = theta + j * tau / 5 + rng.uniform(-.22, .22)
            size = radius * r * rng.uniform(.79, 1.13)
            level = z + (h+rng.uniform(-.11, .11))*height - (embed if h < 0 else 0.)
            position = (e + size*cos(a), n + size*aspect*sin(a), level)
            ring.append(batch.vertex(position, _shade(tint, gain * rng.uniform(.82, 1.16))))
        rings.append(ring)
    peak = batch.vertex((e+.16*radius, n, z+height), _shade(tint, 1.13))
    low, high = rings
    for i in range(5):
        batch.faces.extend(((low[i-1], low[i], high[i], high[i-1]), (high[i-1], high[i], peak)))


def _landscape(rocks, trees, rng, occupied):
    for i in range(190):
        e = rng.uniform(5, 610)
        n = _profile(_CAPE, e) + rng.uniform(-4, 7)
        r = rng.uniform(2., 8.)
        _outcrop(rocks, rng, e, n, -.65, r, r * rng.uniform(.45, .94),
                 _shade((.112, .088, .071), rng.uniform(.48, 1.28)))
    # A few low tidal rocks are just visible beyond the shoulder of the dyke.
    for e, n, size in ((53, 77, 6.), (59, 75, 4.), (72, 70, 3.2), (86, 66, 2.5)):
        _outcrop(rocks, rng, e, n, -.75, size, size * .77, (.067, .064, .06))
    for i in range(1650):
        e = rng.uniform(137, 462) if i < 640 else rng.uniform(315, 1100)
        n = rng.uniform(-195, 55) if i < 640 else rng.uniform(-910, -125)
        z = _slope(e, n)
        if z < 5 or any(hypot(e-x, n-y) < r+1.55 for x, y, r in occupied):
            continue
        if z > 29 and sin(.014*e + .023*n + sin(.035*n)) + .62*sin(.036*e - .012*n) > .64:
            continue
        r = rng.uniform(2.2, 5.2) if i < 640 else rng.uniform(4., 9.)
        color = rng.choice(((.04, .069, .032), (.067, .082, .043), (.03, .05, .029),
                            (.076, .099, .047), (.091, .101, .048)))
        _outcrop(trees, rng, e, n, z-.72, r, rng.uniform(.8, 1.48)*r, color, embed=1.25)


def build(land_x, land_y, bearing):
    """Attach at the road centre, using its second leg's clockwise bearing from +Y."""
    rng = Random(50438)
    island = _Batch('Liandao ridges', smooth=True)
    distant = _Batch('Yuntai range', smooth=True)
    quay = _Batch('Yugang Road')
    rocks = _Batch('Exposed reef')
    trees = _Batch('Hillside vegetation', smooth=True)
    houses = (_Batch('Village plaster'), _Batch('Tile roofs'), _Batch('Window openings', .39))
    _terrain(island, rng)
    _terrain(distant, rng, mainland=True)
    _shore(quay)
    occupied = _settlement(houses, rng)
    _landscape(rocks, trees, rng, occupied)
    batches = (island, distant, quay, rocks, trees, *houses)
    triangles = sum(len(f)-2 for batch in batches for f in batch.faces)
    if triangles >= 80000:
        raise ValueError(f'Liandao village exceeds the geometry budget with {triangles} triangles')
    collection = bpy.data.collections.new('Liandao | Village')
    bpy.context.scene.collection.children.link(collection)
    collection['terrain_credit'] = _CREDIT
    collection['triangles'] = triangles
    collection['buildings'] = len(occupied)
    # Local east/north rotated into the lighthouse frame. The final pier axis
    # measures 85.43 degrees clockwise from true north on the Sentinel mosaic.
    for batch in batches:
        batch.link(collection, (land_x, land_y), radians(85.43) - bearing)
    return collection
