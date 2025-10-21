import { createInterface } from 'readline';
import { URL } from 'url';

const readline = createInterface({
    input: process.stdin,
    output: process.stdout
});

const POSTCODES_BASE_URL = 'https://api.postcodes.io';
const TFL_BASE_URL = 'https://api.tfl.gov.uk';

export default class ConsoleRunner {

    async promptForPostcode() {
        return new Promise(resolve => {
            readline.question('\nEnter your postcode: ', postcode => {
                readline.close();
                resolve(postcode.trim());
            });
        });
    }

    displayStopPoints(stopPoints) {
        stopPoints.forEach(point => {
            console.log(point.commonName);
        });
    }

    buildUrl(url, endpoint, parameters) {
        const requestUrl = new URL(endpoint, url);
        parameters.forEach(param => requestUrl.searchParams.append(param.name, param.value));
        return requestUrl.href;
    }

    async makeGetRequest(baseUrl, endpoint, parameters) {
        const url = this.buildUrl(baseUrl, endpoint, parameters);
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}`);
        }
        return response.json();
    }

    async getLocationForPostCode(postcode) {
        const jsonBody = await this.makeGetRequest(POSTCODES_BASE_URL, `postcodes/${postcode}`, []);
        return {
            latitude: jsonBody.result.latitude,
            longitude: jsonBody.result.longitude
        };
    }

    async getNearestStopPoints(latitude, longitude, count) {
        const response = await this.makeGetRequest(
            TFL_BASE_URL,
            `StopPoint`,
            [
                { name: 'stopTypes', value: 'NaptanPublicBusCoachTram' },
                { name: 'lat', value: latitude },
                { name: 'lon', value: longitude },
                { name: 'radius', value: 1000 },
                { name: 'app_id', value: '7a63fce2bab741a9b796d588171f7999' },
                { name: 'app_key', value: 'd7437226621b45edb2407d881736c868' }
            ]
        );

        return response.stopPoints
            .map(sp => ({
                naptanId: sp.naptanId,
                commonName: sp.commonName
            }))
            .slice(0, count);
    }

    async run() {
        try {
            let postcode = await this.promptForPostcode();
            postcode = postcode.replace(/\s/g, '');
            const location = await this.getLocationForPostCode(postcode);
            const stopPoints = await this.getNearestStopPoints(location.latitude, location.longitude, 5);
            this.displayStopPoints(stopPoints);
        } catch (err) {
            console.error('❌ Error:', err.message);
        }
    }
}