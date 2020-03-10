// implementation of the operations in the openapi specification
import maxmind, { CityResponse } from 'maxmind'
import geolite2 from 'geolite2-redist'
import { injectable } from 'inversify'
import { anonymizeIpAddress } from '@lib/common'
import { ApprovedLocation } from '@models/ApprovedLocation'
import { GeoLocation, ILocationService } from './ILocationService'

@injectable()
export class LocationService implements ILocationService {
  public getGeolocationFromIp = async (ipAddress: string): Promise<GeoLocation | undefined> => {
    try {
      // const cachedLookup = getItemFromCache(CacheCategories.IP_LOOKUP, ipAddress)
      // if (cachedLookup) return cachedLookup as GeoLocation
      const lookup = await geolite2.open<CityResponse>('GeoLite2-City', path => {
        return maxmind.open(path)
      })
      const ipLookup = lookup.get(ipAddress)
      if (!ipLookup) return
      const location: any = {}
      if (ipLookup.city) location.city = ipLookup.city.names.en
      if (ipLookup.continent) location.continent = ipLookup.continent.names.en
      if (ipLookup.country) location.country_code = ipLookup.country.iso_code
      if (ipLookup.location) location.latitude = ipLookup.location.latitude
      if (ipLookup.location) location.longitude = ipLookup.location.longitude
      if (ipLookup.location) location.time_zone = ipLookup.location.time_zone
      if (ipLookup.location) location.accuracy_radius = ipLookup.location.accuracy_radius
      if (ipLookup.postal) location.zip_code = ipLookup.postal.code
      if (ipLookup.subdivisions) location.region_name = ipLookup.subdivisions[0].names.en
      if (ipLookup.subdivisions) location.region_code = ipLookup.subdivisions[0].iso_code
      // storeItemInCache(CacheCategories.IP_LOOKUP, ipAddress, location)
      return location
    } catch (error) {
      //
    }
  }

  public addApprovedLocation = async (userId: number, ipAddress: string) => {
    const subnet = anonymizeIpAddress(ipAddress)
    await ApprovedLocation.query().insert({ userId, subnet })
  }

  public userHasApprovedLocation = async (userId: number, ipAddress: string) => {
    const subnet = anonymizeIpAddress(ipAddress)
    const found = await ApprovedLocation.query().findOne({ userId, subnet })
    return !!found
  }
}
