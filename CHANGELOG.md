# Changelog

## [0.7.0](https://github.com/floci-io/testcontainers-floci-node/compare/v0.6.0...v0.7.0) (2027-01-01)


### Features

* **aws:** add the Floci AWS 2.6.0 settings and EMR Containers ([#107](https://github.com/floci-io/testcontainers-floci-node/issues/107)) ([7ac5bdc](https://github.com/floci-io/testcontainers-floci-node/commit/7ac5bdc8aba07c3949a93d78bff57282abbc1223))

## [0.6.0](https://github.com/floci-io/testcontainers-floci-node/compare/v0.5.0...v0.6.0) (2026-12-23)


### Features

* expand typed service configuration across clouds ([#85](https://github.com/floci-io/testcontainers-floci-node/issues/85)) ([a40a314](https://github.com/floci-io/testcontainers-floci-node/commit/a40a3149bd8e9ea992b35d9f91cf8e0618fc0795))


### Bug Fixes

* **config:** preserve canonical settings and legacy overrides ([66de30c](https://github.com/floci-io/testcontainers-floci-node/commit/66de30cd10be709eca9e9bdd7369634cefce6969))
* **core:** reject conflicting dedicated network settings ([d90a376](https://github.com/floci-io/testcontainers-floci-node/commit/d90a3766e734a993108a1a971058bb3231cf69e0))

## [0.5.0](https://github.com/floci-io/testcontainers-floci-node/compare/v0.4.0...v0.5.0) (2026-12-18)


### Features

* **core:** call the /_floci control plane on every cloud, with a fallback for older images ([#69](https://github.com/floci-io/testcontainers-floci-node/issues/69)) ([64149c7](https://github.com/floci-io/testcontainers-floci-node/commit/64149c7bc4ec20f103d1515f33b35a51511c19f5))


### Bug Fixes

* **aws:** mount Docker socket for EMR docker runner and set FLOCI_BASE_URL ([#74](https://github.com/floci-io/testcontainers-floci-node/issues/74)) ([ee95ae8](https://github.com/floci-io/testcontainers-floci-node/commit/ee95ae836a9244509aa9fc5e89d48f1e71a1db4e))
* **cloudfront:** let the distribution suffix follow the partition ([#52](https://github.com/floci-io/testcontainers-floci-node/issues/52)) ([0e09303](https://github.com/floci-io/testcontainers-floci-node/commit/0e09303bf30e53e059a720df89d3201f7a3e9367))
* **core:** wait for initialization hooks during startup ([#82](https://github.com/floci-io/testcontainers-floci-node/issues/82)) ([a5d7151](https://github.com/floci-io/testcontainers-floci-node/commit/a5d7151adc92fbb0e042f0262b461982959d35eb))

## [0.4.0](https://github.com/floci-io/testcontainers-floci-node/compare/v0.3.0...v0.4.0) (2026-10-15)


### Features

* **az:** add FlociAzContainer for the Floci Azure emulator ([#33](https://github.com/floci-io/testcontainers-floci-node/issues/33)) ([ed016cf](https://github.com/floci-io/testcontainers-floci-node/commit/ed016cf0eb506ef971379e3ba7b71481bf952f9e))
* **gcp:** add FlociGcpContainer for the Floci GCP emulator ([#35](https://github.com/floci-io/testcontainers-floci-node/issues/35)) ([613a399](https://github.com/floci-io/testcontainers-floci-node/commit/613a399d1ce480bab6bffec081075ab8922f35ac))
* **oci:** add FlociOciContainer for the Floci OCI emulator ([#36](https://github.com/floci-io/testcontainers-floci-node/issues/36)) ([259042b](https://github.com/floci-io/testcontainers-floci-node/commit/259042b7eb7b5a193b2975554da47ecdf808b100))

## [0.3.0](https://github.com/floci-io/testcontainers-floci-node/compare/0.2.0...v0.3.0) (2026-10-10)


### Features

* shared core with a cloud descriptor; AWS code moves to src/aws ([#21](https://github.com/floci-io/testcontainers-floci-node/issues/21)) ([625ec07](https://github.com/floci-io/testcontainers-floci-node/commit/625ec07d3770d42af3136028f7660d9c60ab26c8))


### Bug Fixes

* remove Floci's sibling containers on stop; advertise a reachable RDS endpoint ([#23](https://github.com/floci-io/testcontainers-floci-node/issues/23)) ([fa4beeb](https://github.com/floci-io/testcontainers-floci-node/commit/fa4beeb2c0f0cf25cbb4e36a776a926a3608647b))

## [0.2.0](https://github.com/floci-io/testcontainers-floci-node/compare/0.1.0...0.2.0) (2026-10-07)


### Bug Fixes

* increase floci container startup timeout ([#4](https://github.com/floci-io/testcontainers-floci-node/issues/4)) ([f984e10](https://github.com/floci-io/testcontainers-floci-node/commit/f984e1068233c205049fc34401fd167d46a17df5))


### Features

* add full feature parity with Java testcontainers-floci ([#6](https://github.com/floci-io/testcontainers-floci-node/issues/6)) ([ce2326d](https://github.com/floci-io/testcontainers-floci-node/commit/ce2326d27dcc4daad2f5cdc135a2e67e039e33eb))
* make Docker socket mount configurable ([#11](https://github.com/floci-io/testcontainers-floci-node/issues/11)) ([c0bd9bf](https://github.com/floci-io/testcontainers-floci-node/commit/c0bd9bffccd3515ecefd92b9f52a1551966a7a8b))
* publish service ports only when configured ([#12](https://github.com/floci-io/testcontainers-floci-node/issues/12)) ([d715a0a](https://github.com/floci-io/testcontainers-floci-node/commit/d715a0a14337a9e3c2708482171c1afb21644fb4))
