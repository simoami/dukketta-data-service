# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [1.1.0](https://bitbucket.org/dukketta/data-service/compare/v1.0.3...v1.1.0) (2021-08-26)


### Features

* add api key management ([7a0abe2](https://bitbucket.org/dukketta/data-service/commit/7a0abe2d56fffa55e784da05427807d7277b4355))
* add dnd api for flows ([51d50a8](https://bitbucket.org/dukketta/data-service/commit/51d50a8bae14110c8a0a1ab3bb1accb0c4766f93))
* add endpoint to fetch project by flow id ([a84c902](https://bitbucket.org/dukketta/data-service/commit/a84c9022554ef16e3618db5aa811fc4a5f8f51c9))
* add notification service to publish to gcloud pubsub topics ([ef51f52](https://bitbucket.org/dukketta/data-service/commit/ef51f52ada5f7fc33671240e97eb45d8ba7f983f))
* add project transfer endpoint ([4494133](https://bitbucket.org/dukketta/data-service/commit/4494133f147b66e598fbb9640b59ba2c8e3fed1d))
* add pubsup topic for project delete ([6f38b63](https://bitbucket.org/dukketta/data-service/commit/6f38b6395cad74437a970f7fd1669fca2c2f2adf))
* add rearrange for entities ([7f3c9d3](https://bitbucket.org/dukketta/data-service/commit/7f3c9d3f30a83e673866f5b14282a7f26b816dd6))
* add report export to csv apis ([2b47f62](https://bitbucket.org/dukketta/data-service/commit/2b47f6279dd58e7f6ad3974c2dadea8481f14e72))
* add stripe dependency ([f037948](https://bitbucket.org/dukketta/data-service/commit/f03794842eefe8f9264cff391ff4b5506c94a453))
* change membership role from list ([0db7d65](https://bitbucket.org/dukketta/data-service/commit/0db7d658c53e853da2b6b430c1dd0c471d198b45))
* emit pubsub notifications on project operations ([5decc55](https://bitbucket.org/dukketta/data-service/commit/5decc55f3b95c5b34477bd8c96cfb1d70cd848b4))
* **security:** add longer expiry for new password email ([4d57927](https://bitbucket.org/dukketta/data-service/commit/4d57927a62fc2f60c9567d70212900dbe6173878))
* replace project public property with visibility enum ([03727c1](https://bitbucket.org/dukketta/data-service/commit/03727c1a1f418f7e551d6b1eefb30b75a119dec5))


### Bug Fixes

*  permission checks on a collection ([c7961db](https://bitbucket.org/dukketta/data-service/commit/c7961dbbec7d083f4ecd077c230a8f36f5073473))
*  validation of template id in project create ([2eec908](https://bitbucket.org/dukketta/data-service/commit/2eec908d3dfb57f1fc3f8e023f0f4bfc08eda9a9))
* .snyk & package.json to reduce vulnerabilities ([7384219](https://bitbucket.org/dukketta/data-service/commit/738421974cf2297b90997d7afb66d95926b8dcf5))
* access with api key ([a8a03e3](https://bitbucket.org/dukketta/data-service/commit/a8a03e378fbdf7b7a05afcc392754f340aa3a97a))
* add more metadata to sentry ([4964b8f](https://bitbucket.org/dukketta/data-service/commit/4964b8fd628c4f3318543fdc7d0cb3a0baeb8731))
* add tenant, user info params to sentry reporting ([ebd4334](https://bitbucket.org/dukketta/data-service/commit/ebd4334d3bb9e6d9680658fe752d45bedda0ccf9))
* apply snyk protect command to patch security ([5aec701](https://bitbucket.org/dukketta/data-service/commit/5aec7016dbc8a8aa0d163889c82a956ea8255ae0))
* bump moment dep ([2dd6de2](https://bitbucket.org/dukketta/data-service/commit/2dd6de29ab117f26bc5f97eeb70c3a4b4a313272))
* change pubsub topic for dev env ([7974eb7](https://bitbucket.org/dukketta/data-service/commit/7974eb7ced4b9f4795374ae39732a3641a971306))
* change pubsub topic for dev env ([56dbc27](https://bitbucket.org/dukketta/data-service/commit/56dbc279d56bb60421785306925ebeb74aa69e52))
* circleci build ([23c6101](https://bitbucket.org/dukketta/data-service/commit/23c6101f0c66bc2312de2acdfa86925d7c0a1214))
* circleci build ([6ff8cd9](https://bitbucket.org/dukketta/data-service/commit/6ff8cd9b0629779f10330c3ff8ad863d03abc2d4))
* create project from template withput failure ([f8b0b3e](https://bitbucket.org/dukketta/data-service/commit/f8b0b3e7d82984d599246bbc35b196d84339b426))
* decode scope to integer ([88c38bf](https://bitbucket.org/dukketta/data-service/commit/88c38bf8fe42b1ceb746177bf4f9b25434a3e420))
* deployment manifest ([968d75d](https://bitbucket.org/dukketta/data-service/commit/968d75d8695335dc9fd24df9797d4b0b4fe46776))
* deployment manifest ([bfa2bc0](https://bitbucket.org/dukketta/data-service/commit/bfa2bc0acc1415858c071fadb75e1966baac7550))
* disable snyk temporarily to speed up builds ([f78eafb](https://bitbucket.org/dukketta/data-service/commit/f78eafb2c4e6e95feb9d762a3c45aedaf7f38f00))
* docker image errors ([743af62](https://bitbucket.org/dukketta/data-service/commit/743af62e544d94ce1e891b3ce3f91a3069830c98))
* dockerfile permission ([d47ca56](https://bitbucket.org/dukketta/data-service/commit/d47ca56c99a280ed40bf826c42d104bf218b1019))
* enforce permissions for projects ([38382bf](https://bitbucket.org/dukketta/data-service/commit/38382bfbcb9e8798d82857f6e74d7ce276c761af))
* extend new password expiry to 24h ([7ad6150](https://bitbucket.org/dukketta/data-service/commit/7ad61500a362b1bb5ebdbb0db365e58ed35264d1))
* fix hash id decoding. add validation to group controller ([de72674](https://bitbucket.org/dukketta/data-service/commit/de7267454ebf534c8276c74a942a814efae5c22b))
* flow update validation ([13f309b](https://bitbucket.org/dukketta/data-service/commit/13f309b08e4569f49c247271ee2b7ef95e00789a))
* handle undefined templateId ([9667bf3](https://bitbucket.org/dukketta/data-service/commit/9667bf36b30db26d00889c8ddd4bdce2e78cae38))
* increase members pagination limit to 100 ([20c481e](https://bitbucket.org/dukketta/data-service/commit/20c481eba5c353f27f6616782fa678c47bf6d469))
* invite email to include expiration string ([c31b5f2](https://bitbucket.org/dukketta/data-service/commit/c31b5f2f6e8f0fb6431387acde68e8cf87a197f4))
* jest config ([b72cf76](https://bitbucket.org/dukketta/data-service/commit/b72cf76f3994daa5073a49aaba1245edacc85398))
* jest config ([9887c78](https://bitbucket.org/dukketta/data-service/commit/9887c7893c8a7f639eab90735dac89ad0b46b34a))
* openapi spec validation ([b9a6291](https://bitbucket.org/dukketta/data-service/commit/b9a6291c4383551645336dac662eb308973787da))
* package.json & yarn.lock to reduce vulnerabilities ([d957bfd](https://bitbucket.org/dukketta/data-service/commit/d957bfd4d97e39ac08db6a871c323c441726755f))
* package.json & yarn.lock to reduce vulnerabilities ([c3f3234](https://bitbucket.org/dukketta/data-service/commit/c3f3234753bfc3112fe06158dcbb778780588b94))
* package.json & yarn.lock to reduce vulnerabilities ([a80c6a6](https://bitbucket.org/dukketta/data-service/commit/a80c6a6fbd6d1af7a0a0433260069eb8487081f3))
* pin geolite2-redist to avoid engine mismatch introduced in 1.0.5 ([dc5f5c7](https://bitbucket.org/dukketta/data-service/commit/dc5f5c781e7a7e69400effa81b8209a1a46b3f52))
* policy testing ([c9563cd](https://bitbucket.org/dukketta/data-service/commit/c9563cda230a59f12daef1e1d38ed506f76ad400))
* project access ([4b33882](https://bitbucket.org/dukketta/data-service/commit/4b33882d47fe6ce989bd68ada44d6156c275b950))
* project hierarchy with ordered groups and flows ([c70e736](https://bitbucket.org/dukketta/data-service/commit/c70e736f96f1d707bb7a905fc2a0b2ff1f98e2c6))
* project validation to allow blank templateid ([896a37a](https://bitbucket.org/dukketta/data-service/commit/896a37a0177a14f462b81413a4d08dd5c9c3961b))
* remove non prod flag ([f511a2b](https://bitbucket.org/dukketta/data-service/commit/f511a2b35d2c303729a0059d15ea0f8adb57ac7b))
* remove public field name when inviting member ([23dd6e9](https://bitbucket.org/dukketta/data-service/commit/23dd6e956172dd00fc05f7cc9c096c9ab31bc61f))
* remove restrictions on number of orgs ([fdd32ef](https://bitbucket.org/dukketta/data-service/commit/fdd32ef262882044e29f4b003ec11d0f1c25f2f1))
* revert interactive ([1503e47](https://bitbucket.org/dukketta/data-service/commit/1503e47007f1b93e640a98383a44c16310514125))
* skip bad moment version ([e68ab80](https://bitbucket.org/dukketta/data-service/commit/e68ab805084f60152662c119ddf9b80a5717c7df))
* snyk policy ([3af8fa0](https://bitbucket.org/dukketta/data-service/commit/3af8fa05188d6fc79d9b294aeb39c5d65edb936f))
* switch docker base image to speed up build process ([ef82f80](https://bitbucket.org/dukketta/data-service/commit/ef82f8085d8eb137162fd1bdc95da428affcdd7f))
* temporary disable date-time formatting ([58fd7c7](https://bitbucket.org/dukketta/data-service/commit/58fd7c70f3e96e2e5da9dcad4e3c88b62dcf5101))
* typescript compile errors ([0483728](https://bitbucket.org/dukketta/data-service/commit/048372849301dd667b529c3af8136135db75d059))
* update download endpoint with signed url ([be408a4](https://bitbucket.org/dukketta/data-service/commit/be408a457f5174eb9ee96e04e4b08f5a6f03bb46))
* update export service port config ([5070ceb](https://bitbucket.org/dukketta/data-service/commit/5070cebcf7e805d79019f3f8fe90d1aaf54079cc))
* update seed data ([0c17335](https://bitbucket.org/dukketta/data-service/commit/0c17335b1062792f3e0b2893dbb3a81c3fd7f5cd))

### [1.0.3](https://bitbucket.org/dukketta/data-service/compare/v1.0.2...v1.0.3) (2020-03-21)


### Bug Fixes

* update sentry config ([421b026](https://bitbucket.org/dukketta/data-service/commit/421b026a47197de4e87c83300b10d7efb61d0228))

### [1.0.2](https://bitbucket.org/dukketta/data-service/compare/v1.0.1...v1.0.2) (2020-03-21)


### Bug Fixes

* sentry configuration ([ded1fd0](https://bitbucket.org/dukketta/data-service/commit/ded1fd0aca5e06572f826efb6d8de30f898e7263))

### 1.0.1 (2020-03-17)


### Bug Fixes

* package.json & yarn.lock to reduce vulnerabilities ([d7d6ac8](https://bitbucket.org/dukketta/data-service/commit/d7d6ac8361929a5a3296791c303f357c2f2891b1))
